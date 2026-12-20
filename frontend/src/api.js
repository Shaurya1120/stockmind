import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL || '/api/v1',timeout:90000});
export const backendConfigured=!!import.meta.env.VITE_API_URL || !location.hostname.endsWith('.vercel.app');
let token=sessionStorage.getItem('stockmind.token');
export function setToken(value){token=value;if(value)sessionStorage.setItem('stockmind.token',value);else sessionStorage.removeItem('stockmind.token');}
export function getToken(){return token;}
api.interceptors.request.use(config=>{if(token) config.headers.Authorization='Bearer '+token; return config;});
api.interceptors.response.use(response=>response,error=>{
  if(error.response?.status===401&&token&&!error.config?.url?.includes('/auth/login')){
    setToken(null);window.dispatchEvent(new Event('stockmind-session-expired'));
  }
  return Promise.reject(error);
});
export function errorText(error){return error.response?.data?.detail || (error.response?.status===503?'Service unavailable. Check the connection and retry.':error.response?.status===401?'Please sign in again.':error.response?.status===403?'You do not have permission for this action.':error.code==='ECONNABORTED'?'The server took too long to respond. Please retry.':!error.response?'Unable to reach the server. Check your connection and retry.':error.message || 'Request failed.');}
