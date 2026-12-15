import jp.ldtest.drive.ToolUpdateFormat;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.util.Base64;

public class SignToolUpdate {
    public static void main(String[] args) throws Exception {
        if(args.length!=4) throw new IllegalArgumentException("code name input output required");
        if(!args[0].matches("[1-9][0-9]{0,8}")) throw new IllegalArgumentException("Invalid code");
        int code=Integer.parseInt(args[0]);
        if(code<=8) throw new IllegalArgumentException("Update must be newer than initial APK");
        char[] password=System.getenv("KEYSTORE_PASSWORD").toCharArray();
        byte[] store=Base64.getDecoder().decode(System.getenv("KEYSTORE_BASE64").replaceAll("\\s", ""));
        KeyStore ks=KeyStore.getInstance("PKCS12");
        try(ByteArrayInputStream in=new ByteArrayInputStream(store)) { ks.load(in,password); }
        PrivateKey key=(PrivateKey)ks.getKey("drive",password);
        java.util.Arrays.fill(store,(byte)0); java.util.Arrays.fill(password,'\0');
        byte[] payload=ToolUpdateFormat.payload(code,args[1],Files.readAllBytes(Path.of(args[2])));
        Signature signer=Signature.getInstance(ToolUpdateFormat.algorithm(key));
        signer.initSign(key); signer.update(payload); byte[] signature=signer.sign();
        ToolUpdateFormat.verify(payload,signature,ks.getCertificate("drive").getPublicKey());
        String wire=Base64.getEncoder().encodeToString(payload)+"\n"+Base64.getEncoder().encodeToString(signature)+"\n";
        byte[] output=wire.getBytes(StandardCharsets.US_ASCII);
        if(output.length>ToolUpdateFormat.MAX_WIRE) throw new IllegalArgumentException("Update too large");
        Files.write(Path.of(args[3]),output);
        System.out.println("Signed and self-verified public update artifact: "+args[1]);
    }
}
