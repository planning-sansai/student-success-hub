const host=window.location.port==='4200'
  ? `${window.location.protocol}//${window.location.hostname}`
  : window.location.origin;

export const API_BASE=`${host}/student-success-hub-api/index.php`;
