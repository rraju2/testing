export const environment = {
    production: false,
    application: {
        name: 'MyProject',
        logoUrl: '',
    },
    oAuthConfig: {
        issuer: 'https://localhost:44301', // Your AuthServer URL
        redirectUri: 'http://localhost:4200',
        clientId: 'MyProject_App',
        responseType: 'code',
        scope: 'offline_access openid profile role email phone MyProject',
        requireHttps: true,
    },
    apis: {
        default: {
            url: 'https://localhost:44325', // Your WebGateway URL
            rootNamespace: 'MyProject',
        },
    },
};
