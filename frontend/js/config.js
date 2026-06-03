(function () {
  const localBackend = 'http://localhost:5000/api';
  const origin = window.location.origin || '';
  const isBackendOrigin = origin.includes('localhost:5000') || origin.includes('127.0.0.1:5000');
  const isLocalFrontend = window.location.protocol === 'file:' || origin.includes(':5500');

  window.TECHNOVA_CONFIG = {
    API_BASE_URL: isBackendOrigin ? '/api' : (isLocalFrontend ? localBackend : '/api')
  };
})();
