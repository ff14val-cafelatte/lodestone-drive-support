package jp.ldtest.drive;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Arrays;

/** The signature covers the product, engine API, version and every byte of JS. */
public final class ToolUpdateFormat {
    public static final String DOMAIN = "LODestone-drive-script-update-v1";
    public static final String APP = "jp.ldtest.drive";
    public static final int ENGINE = 1, MAX_SCRIPT = 256 * 1024, MAX_WIRE = 384 * 1024;
    private ToolUpdateFormat() {}
    public static String algorithm(Key key) throws Exception {
        if ("RSA".equalsIgnoreCase(key.getAlgorithm())) return "SHA256withRSA";
        if ("EC".equalsIgnoreCase(key.getAlgorithm())) return "SHA256withECDSA";
        throw new java.security.GeneralSecurityException("Unsupported key");
    }
    public static byte[] payload(int code, String name, byte[] js) throws Exception {
        if (code < 1 || !name.matches("[0-9]{1,4}\\.[0-9]{1,4}\\.[0-9]{1,4}") || js.length == 0 || js.length > MAX_SCRIPT)
            throw new IllegalArgumentException("Invalid update");
        String script = new String(js, StandardCharsets.UTF_8);
        if (!Arrays.equals(js, script.getBytes(StandardCharsets.UTF_8)) || script.indexOf('\0') >= 0)
            throw new IllegalArgumentException("Invalid script encoding");
        byte[] head = (DOMAIN + "\n" + APP + "\n" + ENGINE + "\n" + code + "\n" + name + "\n").getBytes(StandardCharsets.UTF_8);
        byte[] result = Arrays.copyOf(head, head.length + js.length);
        System.arraycopy(js, 0, result, head.length, js.length);
        return result;
    }
    public static final class Verified {
        public final int code;
        public final String name, script;
        private Verified(int c, String n, String s) { code=c; name=n; script=s; }
    }
    public static Verified verify(byte[] payload, byte[] sig, PublicKey key) throws Exception {
        if (payload.length > MAX_SCRIPT+256 || sig.length == 0 || sig.length > 8192)
            throw new IllegalArgumentException("Invalid size");
        Signature verifier = Signature.getInstance(algorithm(key));
        verifier.initVerify(key); verifier.update(payload);
        if (!verifier.verify(sig)) throw new java.security.SignatureException("Bad signature");
        String all = new String(payload, StandardCharsets.UTF_8);
        if (!Arrays.equals(payload, all.getBytes(StandardCharsets.UTF_8))) throw new IllegalArgumentException("Invalid UTF-8");
        String[] p = all.split("\n", 6);
        if (p.length != 6 || !DOMAIN.equals(p[0]) || !APP.equals(p[1]) || !Integer.toString(ENGINE).equals(p[2]))
            throw new IllegalArgumentException("Wrong product or engine");
        if (!p[3].matches("[1-9][0-9]{0,8}")) throw new IllegalArgumentException("Invalid version code");
        int code = Integer.parseInt(p[3]);
        if (!Arrays.equals(payload, payload(code, p[4], p[5].getBytes(StandardCharsets.UTF_8))))
            throw new IllegalArgumentException("Invalid payload");
        return new Verified(code,p[4],p[5]);
    }
}
