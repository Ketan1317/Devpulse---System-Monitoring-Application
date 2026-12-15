#!/bin/sh
set -eu

if [ -n "${DB_CA_CERT_FILE:-}" ]; then
    if [ ! -r "$DB_CA_CERT_FILE" ]; then
        printf '%s\n' 'DB_CA_CERT_FILE must point to a readable PEM CA certificate.' >&2
        exit 1
    fi

    case "${DB_URL:-}" in
        jdbc:mysql://*\?*) ;;
        *) printf '%s\n' 'Set DB_URL to a MySQL JDBC URL with sslMode=VERIFY_IDENTITY.' >&2; exit 1 ;;
    esac
    case "&${DB_URL#*\?}&" in
        *'&sslMode=VERIFY_IDENTITY&'*) ;;
        *) printf '%s\n' 'DB_CA_CERT_FILE requires sslMode=VERIFY_IDENTITY in DB_URL.' >&2; exit 1 ;;
    esac

    store="$(mktemp -d /tmp/devpulse-mysql.XXXXXX)/ca.p12"
    keytool -importcert -noprompt -alias mysql-ca -file "$DB_CA_CERT_FILE" \
        -keystore "$store" -storetype PKCS12 -storepass changeit
    export DB_URL="$DB_URL&trustCertificateKeyStoreUrl=file:$store&trustCertificateKeyStoreType=PKCS12&trustCertificateKeyStorePassword=changeit"
fi

exec "$@"
