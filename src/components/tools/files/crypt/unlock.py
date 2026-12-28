import struct, sys, unicodedata
from argon2.low_level import hash_secret_raw, Type
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

data = open(sys.argv[1], "rb").read()
password = unicodedata.normalize("NFKC", input("Password: ")).encode()
head = data[:64]
assert head[:8] == b"OTDFILE1"
memory, passes, lanes, chunk = struct.unpack(">4I", head[8:24])
keys = hash_secret_raw(password, head[24:40], passes, memory, lanes, 48, Type.ID)
assert keys[32:] == head[48:], "wrong password"
aes, step, plain = AESGCM(keys[:32]), chunk + 16, b""
parts = [data[i:i + step] for i in range(64, len(data), step)]
for n, part in enumerate(parts):
    nonce = head[40:47] + struct.pack(">IB", n, n == len(parts) - 1)
    plain += aes.decrypt(nonce, part, head)
size = struct.unpack(">H", plain[:2])[0]
open("unlocked-" + plain[2:2 + size].decode().replace("/", "_"), "wb").write(plain[2 + size:])
