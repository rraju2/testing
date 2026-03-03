export const environment = {
    production: true,
    application: {
        name: 'MyProject',
        logoUrl: '',
    },
    oAuthConfig: {
        issuer: 'https://auth.yourdomain.com',
        redirectUri: 'https://app.yourdomain.com',
        clientId: 'MyProject_App',
        responseType: 'code',
        scope: 'offline_access openid profile role email phone MyProject',
        requireHttps: true,
    },
    apis: {
        default: {
            url: 'https://gateway.yourdomain.com', // Production WebGateway URL
            rootNamespace: 'MyProject',
        },
    },
};
