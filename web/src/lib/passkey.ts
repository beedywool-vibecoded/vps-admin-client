// The panel's passkeys (WebAuthn ceremonies): sign in, and save one after pairing or for another
// authenticator. The agent sends options with base64url fields (go-webauthn) and reads the credential
// back as JSON in the same encoding. Panel build only: the client signs in with its device token.
import { b64urlToBytes, bytesToB64url } from '@beedywool/kit/lib/b64url';
import { request } from './api';

interface Options {
    ceremony: string;
    publicKey: Record<string, unknown>;
}
type Descriptor = { id: string; type: string; transports?: string[] };
type Json = Record<string, unknown>;

function decodeDescriptors(list: unknown): PublicKeyCredentialDescriptor[] | undefined {
    if (!Array.isArray(list)) return undefined;
    return (list as Descriptor[]).map((d) => ({
        type: 'public-key' as const,
        id: b64urlToBytes(d.id),
        transports: d.transports as AuthenticatorTransport[] | undefined,
    }));
}

function credentialJSON(cred: PublicKeyCredential): unknown {
    // Native toJSON exists in current browsers; the manual path covers older ones.
    const native = (cred as unknown as { toJSON?: () => unknown }).toJSON;
    if (typeof native === 'function') return native.call(cred);
    const r = cred.response as AuthenticatorAttestationResponse & AuthenticatorAssertionResponse;
    const response: Json = { clientDataJSON: bytesToB64url(r.clientDataJSON) };
    if ('attestationObject' in r && r.attestationObject) {
        response.attestationObject = bytesToB64url(r.attestationObject);
        response.transports = r.getTransports?.() ?? [];
    } else {
        response.authenticatorData = bytesToB64url(r.authenticatorData);
        response.signature = bytesToB64url(r.signature);
        if (r.userHandle) response.userHandle = bytesToB64url(r.userHandle);
    }
    return {
        id: cred.id,
        rawId: bytesToB64url(cred.rawId),
        type: cred.type,
        response,
        clientExtensionResults: cred.getClientExtensionResults(),
        authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    };
}

export const passkeysSupported = () =>
    typeof window !== 'undefined' && 'PublicKeyCredential' in window && window.isSecureContext;

export async function registerPasskey(): Promise<void> {
    const opts = await request<Options>('POST', '/api/auth/passkey/register/begin');
    const pk = opts.publicKey as Json & { challenge: string; user: Json & { id: string } };
    const cred = (await navigator.credentials.create({
        publicKey: {
            ...pk,
            challenge: b64urlToBytes(pk.challenge),
            user: { ...pk.user, id: b64urlToBytes(pk.user.id) },
            excludeCredentials: decodeDescriptors(pk.excludeCredentials),
        } as unknown as PublicKeyCredentialCreationOptions,
    })) as PublicKeyCredential | null;
    if (!cred) throw new Error('Passkey creation was cancelled.');
    await request(
        'POST',
        `/api/auth/passkey/register/finish?ceremony=${encodeURIComponent(opts.ceremony)}`,
        credentialJSON(cred)
    );
}

export async function loginWithPasskey(): Promise<void> {
    const opts = await request<Options>('POST', '/api/auth/passkey/login/begin');
    const pk = opts.publicKey as Json & { challenge: string };
    const cred = (await navigator.credentials.get({
        publicKey: {
            ...pk,
            challenge: b64urlToBytes(pk.challenge),
            allowCredentials: decodeDescriptors(pk.allowCredentials),
        } as unknown as PublicKeyCredentialRequestOptions,
    })) as PublicKeyCredential | null;
    if (!cred) throw new Error('Sign-in was cancelled.');
    await request(
        'POST',
        `/api/auth/passkey/login/finish?ceremony=${encodeURIComponent(opts.ceremony)}`,
        credentialJSON(cred)
    );
}
