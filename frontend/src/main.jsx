/**
 * src/main.jsx – the START of the app. index.html loads this file first.
 *
 * WHAT: Wires everything together, then tells React to draw <App/> inside <div id="root">.
 * The wrappers ("providers") give every component below them access to something:
 *   <StrictMode>          extra development checks (runs effects twice to reveal bugs)
 *   <GoogleOAuthProvider> Google sign-in (only when VITE_GOOGLE_CLIENT_ID is set)
 *   <Provider store>      the Redux store → useSelector / useDispatch work everywhere
 *   <BrowserRouter>       the URL → <Routes>, <Link>, useNavigate work everywhere
 * SEE: docs/concepts/01-how-a-spa-works.md
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';

import App from './App';
import store from './store';
import { setupInterceptors } from './api/axios';
import { createSessionExpiredHandler } from './api/sessionExpired';
import { GOOGLE_CLIENT_ID } from './utils/constants';
import './styles/index.css'; // Vite bundles the CSS too

// Attach the JWT to every request, and log out cleanly when the server answers 401
setupInterceptors(store, createSessionExpiredHandler(store));

const app = (
  <Provider store={store}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </Provider>
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* The Google button only works inside this provider, so it is added only when configured */}
    {GOOGLE_CLIENT_ID ? (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{app}</GoogleOAuthProvider>
    ) : (
      app
    )}
  </StrictMode>,
);
