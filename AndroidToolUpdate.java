package jp.ldtest.drive;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.AtomicFile;
import android.util.Base64;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import javax.net.ssl.HttpsURLConnection;

final class AndroidToolUpdate {
    private static final String URL_STRING = "https://ff14val-cafelatte.github.io/lodestone-drive-support/android-tool-update.txt";
    private final AtomicFile storage;
    private final SharedPreferences prefs;
    final int baseCode;
    final String baseName;
    private final PublicKey key;
    static final class Candidate {
        final ToolUpdateFormat.Verified data;
        private final byte[] wire;
        Candidate(ToolUpdateFormat.Verified d, byte[] w) { data=d; wire=w; }
    }
    @SuppressWarnings("deprecation")
    AndroidToolUpdate(Context ctx) throws Exception {
        PackageManager pm=ctx.getPackageManager();
        PackageInfo info=pm.getPackageInfo(ctx.getPackageName(), Build.VERSION.SDK_INT>=28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES);
        baseCode=info.versionCode; baseName=info.versionName;
        android.content.pm.Signature[] signers=Build.VERSION.SDK_INT>=28 ? info.signingInfo.getApkContentsSigners() : info.signatures;
        if (signers==null || signers.length!=1 || !ToolUpdateFormat.APP.equals(ctx.getPackageName())) throw new SecurityException("Unsupported APK signer");
        key=CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(signers[0].toByteArray())).getPublicKey();
        storage=new AtomicFile(new File(ctx.getFilesDir(),"drive-tool-update-v1.signed"));
        prefs=ctx.getSharedPreferences("drive_tool_update_v1",Context.MODE_PRIVATE);
    }
    private static byte[] readLimited(InputStream in) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream(); byte[] b=new byte[8192]; int n;
        while((n=in.read(b))!=-1) { if(out.size()+n>ToolUpdateFormat.MAX_WIRE) throw new IOException("Update too large"); out.write(b,0,n); }
        return out.toByteArray();
    }
    private Candidate decode(byte[] wire) throws Exception {
        if(wire.length>ToolUpdateFormat.MAX_WIRE) throw new IOException("Update too large");
        String[] p=new String(wire,StandardCharsets.US_ASCII).split("\n",-1);
        if(p.length!=3 || !p[2].isEmpty() || !p[0].matches("[A-Za-z0-9+/]+={0,2}") || !p[1].matches("[A-Za-z0-9+/]+={0,2}")) throw new IOException("Invalid update format");
        byte[] payload=Base64.decode(p[0],Base64.NO_WRAP), sig=Base64.decode(p[1],Base64.NO_WRAP);
        return new Candidate(ToolUpdateFormat.verify(payload,sig,key),wire);
    }
    private int floor() { return Math.max(baseCode,prefs.getInt("highest",baseCode)); }
    synchronized Candidate load() {
        try(InputStream in=storage.openRead()) {
            Candidate c=decode(readLimited(in));
            if(c.data.code<=baseCode || c.data.code<floor()) return null;
            if(!prefs.edit().putInt("highest",c.data.code).commit()) return null;
            return c;
        } catch(Exception e) { return null; }
    }
    Candidate fetch(int current) throws Exception {
        HttpsURLConnection c=(HttpsURLConnection)new URL(URL_STRING).openConnection();
        try {
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
            c.setUseCaches(false); c.setRequestMethod("GET");
            c.setRequestProperty("Accept","text/plain"); c.setRequestProperty("Cache-Control","no-cache");
            c.setRequestProperty("Cookie",""); c.setRequestProperty("Authorization","");
            int status=c.getResponseCode();
            if(status==404) return null; // no update has been published yet
            if(status!=200 || c.getContentLength()>ToolUpdateFormat.MAX_WIRE) throw new IOException("Update unavailable");
            Candidate candidate;
            try(InputStream in=c.getInputStream()) { candidate=decode(readLimited(in)); }
            if(candidate.data.code<floor() && candidate.data.code>baseCode) throw new SecurityException("Old update");
            return candidate.data.code>current && candidate.data.code>baseCode ? candidate : null;
        } finally { c.disconnect(); }
    }
    synchronized void install(Candidate offered, int current) throws Exception {
        Candidate c=decode(offered.wire); // verify again just before persistence
        if(c.data.code<=current || c.data.code<=baseCode || c.data.code<floor()) throw new SecurityException("Old update");
        FileOutputStream out=null;
        try { out=storage.startWrite(); out.write(c.wire); out.getFD().sync(); storage.finishWrite(out); out=null; }
        finally { if(out!=null) storage.failWrite(out); }
        Candidate check=load(); if(check==null || check.data.code!=c.data.code) throw new IOException("Cannot verify saved update");
    }
    synchronized void reset() throws IOException {
        storage.delete();
        try(InputStream in=storage.openRead()) { throw new IOException("Cannot remove update"); }
        catch(FileNotFoundException expected) { /* keep the highest accepted version */ }
    }
}
