export const environment = {
  production: false,
  apiUrl: '/api',
  keycloak: {
    issuerUrl: 'http://localhost:8081/realms/servicio-social-realm',
    clientId: 'frontend'
  },
  wsUrl: 'ws://localhost:8080/ws-chat'
};
