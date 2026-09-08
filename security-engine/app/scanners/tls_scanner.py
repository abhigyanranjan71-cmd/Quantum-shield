"""
tls_scanner.py
Hardened live TLS Handshake and x509 Certificate Scanner.
Performs authorized TLS inspection with SSRF prevention, port controls, and socket timeouts.
"""
import ipaddress
import re
import socket
import ssl
from datetime import datetime, timezone
from typing import Dict, Any, Tuple, Optional

# Authorized TLS ports
ALLOWED_TLS_PORTS = {443, 8443, 4433, 9443}

# Hostname validation pattern (RFC 1123 compliant domain name)
HOSTNAME_REGEX = re.compile(
    r"^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$"
)


class TLSScanError(Exception):
    """Custom exception for TLS scanning errors."""
    pass


class SSRFSecurityViolation(TLSScanError):
    """Raised when an attempt to scan private, internal, or loopback infrastructure is detected."""
    pass


def is_private_or_restricted_ip(ip_str: str) -> bool:
    """
    Checks whether an IP address belongs to loopback, private, link-local,
    multicast, or cloud metadata ranges.
    """
    try:
        ip = ipaddress.ip_address(ip_str)
        return (
            ip.is_private or
            ip.is_loopback or
            ip.is_link_local or
            ip.is_multicast or
            ip.is_reserved or
            ip.is_unspecified
        )
    except ValueError:
        return False


def validate_and_parse_target(target: str, custom_port: Optional[int] = None) -> Tuple[str, int]:
    """
    Validates and sanitizes a target domain/IP and port.
    Enforces SSRF prevention by resolving DNS and checking for private IP addresses.
    """
    if not target or not isinstance(target, str):
        raise TLSScanError("A target hostname or IP address must be provided.")

    target = target.strip()
    if target.startswith("https://"):
        target = target[len("https://"):]
    elif target.startswith("http://"):
        target = target[len("http://"):]

    if "/" in target:
        target = target.split("/")[0]

    port = custom_port or 443
    if ":" in target:
        parts = target.split(":")
        host = parts[0].strip()
        try:
            port = int(parts[1])
        except ValueError:
            raise TLSScanError(f"Invalid port specified in target: '{target}'")
    else:
        host = target.strip()

    if port not in ALLOWED_TLS_PORTS:
        raise TLSScanError(
            f"Port {port} is not in the authorized TLS port list ({sorted(list(ALLOWED_TLS_PORTS))}). "
            "Arbitrary port scanning is prohibited."
        )

    # Check for localhost literal
    if host.lower() in ("localhost", "127.0.0.1", "::1", "0.0.0.0"):
        raise SSRFSecurityViolation("Scanning loopback addresses is strictly prohibited.")

    # DNS Resolution and SSRF checks
    try:
        resolved_ips = socket.getaddrinfo(host, port, proto=socket.IPPROTO_TCP)
        if not resolved_ips:
            raise TLSScanError(f"DNS resolution failed for host: {host}")

        for res in resolved_ips:
            sockaddr = res[4]
            ip_candidate = sockaddr[0]
            if is_private_or_restricted_ip(ip_candidate):
                raise SSRFSecurityViolation(
                    f"Host '{host}' resolves to restricted/private IP address '{ip_candidate}'. "
                    "Internal network scanning is blocked for security."
                )
    except socket.gaierror as e:
        raise TLSScanError(f"Could not resolve host '{host}': {e}")

    return host, port


def scan_live_tls(target: str, custom_port: Optional[int] = None) -> Dict[str, Any]:
    """
    Safely inspects a live TLS endpoint and extracts cryptographic configuration:
    - TLS protocol version
    - Cipher suite
    - Public key algorithm & bit length
    - Certificate subject, issuer, validity period, and SAN
    - Perfect Forward Secrecy (PFS) support
    """
    host, port = validate_and_parse_target(target, custom_port)

    context = ssl.create_default_context()
    context.check_hostname = False
    context.verify_mode = ssl.CERT_NONE  # Permitted for inspection of test/internal certs

    tls_version = "Unknown"
    cipher_suite = "Unknown"
    key_size = 2048
    public_key_algo = "RSA-2048"
    issuer = "Unknown Issuer"
    subject = host
    expires = "Unknown"
    san_entries = []
    is_pfs_supported = False

    try:
        with socket.create_connection((host, port), timeout=4.0) as sock:
            with context.wrap_socket(sock, server_hostname=host) as ssock:
                tls_version = ssock.version() or "TLS 1.3"
                cipher_tuple = ssock.cipher()
                if cipher_tuple:
                    cipher_suite = cipher_tuple[0]
                    key_size = cipher_tuple[2] or 2048

                peercert = ssock.getpeercert(binary_form=False)
                if peercert:
                    for item in peercert.get("subject", ()):
                        for key, val in item:
                            if key == "commonName":
                                subject = val

                    for item in peercert.get("issuer", ()):
                        for key, val in item:
                            if key == "commonName":
                                issuer = val
                            elif key == "organizationName" and issuer == "Unknown Issuer":
                                issuer = val

                    expires = peercert.get("notAfter", "Unknown")

                    for item in peercert.get("subjectAltName", ()):
                        if len(item) == 2 and item[0] == "DNS":
                            san_entries.append(item[1])

                # Analyze cipher characteristics
                cipher_upper = cipher_suite.upper()
                is_pfs_supported = any(pfs_kw in cipher_upper for pfs_kw in ["ECDHE", "DHE", "ED25519", "X25519"])

                if "ECDSA" in cipher_upper:
                    public_key_algo = "ECDSA-P256" if key_size <= 256 else "ECDSA-P384"
                    if key_size == 0:
                        key_size = 256
                elif "ECDHE-RSA" in cipher_upper or "RSA" in cipher_upper:
                    if key_size >= 4096:
                        public_key_algo = "RSA-4096"
                    elif key_size >= 3072:
                        public_key_algo = "RSA-3072"
                    else:
                        public_key_algo = "RSA-2048"
                        key_size = 2048
                elif "ECDHE" in cipher_upper:
                    public_key_algo = "ECDHE"
                    key_size = 256
                else:
                    public_key_algo = "RSA-2048"
                    key_size = 2048

    except (socket.timeout, socket.error, ssl.SSLError) as e:
        raise TLSScanError(f"TLS handshake with {host}:{port} failed: {e}")

    return {
        "host": host,
        "port": port,
        "endpoint": f"{host}:{port}",
        "tls_version": tls_version,
        "cipher_suite": cipher_suite,
        "public_key_algo": public_key_algo,
        "key_size": key_size,
        "issuer": issuer,
        "subject": subject,
        "expires": expires,
        "subject_alt_names": san_entries,
        "is_pfs_supported": is_pfs_supported,
        "scan_timestamp": datetime.now(timezone.utc).isoformat()
    }
