// OAuth 2.0 Configuration
const OAUTH_CONFIG = {
    // WSO2 Identity Server configuration
    clientId: '_s6exMe1NjucBIxkhKD58bF09iga',
    clientSecret: 'n3bWlb6ADlN9lPpIBIMfIP6JbuBDKyEDHT7OfEtQJioa',
    
    // URLs - Adjust these based on your WSO2 setup
    authorizationEndpoint: 'https://localhost:9443/oauth2/authorize',
    tokenEndpoint: 'https://localhost:9443/oauth2/token',
    userInfoEndpoint: 'https://localhost:9443/oauth2/userinfo',
    revokeEndpoint: 'https://localhost:9443/oauth2/revoke',
    
    // Redirect URI
    redirectUri: 'http://localhost:5500',
    
    // Scopes
    scope: 'openid profile email',
    
    // Response type for Authorization Code Flow
    responseType: 'code',
};

// Backend API Configuration
const API_CONFIG = {
    baseUrl: 'http://localhost:3000/api',
    endpoints: {
        transactions: '/transactions',
        summary: '/summary',
        logout: '/logout'
    }
};

// Storage keys
const STORAGE_KEYS = {
    accessToken: 'mm_access_token',
    idToken: 'mm_id_token',
    refreshToken: 'mm_refresh_token',
    userInfo: 'mm_user_info',
    authorizationCode: 'mm_auth_code',
    state: 'mm_oauth_state'
};
