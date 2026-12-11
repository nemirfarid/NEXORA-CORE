export type AccessTokenProvider = () => Promise<string | null>;

let accessTokenProvider: AccessTokenProvider = async () => null;

/**
 * The OIDC bootstrap layer may inject a provider later.
 * Tokens are never persisted by this module or written to browser storage.
 */
export function configureAccessTokenProvider(provider: AccessTokenProvider): void {
  accessTokenProvider = provider;
}

export function getAccessToken(): Promise<string | null> {
  return accessTokenProvider();
}
