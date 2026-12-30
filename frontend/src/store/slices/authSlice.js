/**
 * src/store/slices/authSlice.js – WHO is logged in (user + token) and the login actions.
 *
 * WHAT: A Redux Toolkit "slice" = one piece of the global state + the functions that may
 *       change it. This slice holds { user, token, status }.
 * WHY GLOBAL? The Navbar, the route guards, the banner and many pages all need to know
 *       who is logged in. Keeping it in ONE store means they always agree.
 * WHERE: component → dispatch(login(values)) → thunk calls authApi → reducer saves the result
 *        → every component that "selects" auth state re-renders.
 * SEE: docs/concepts/05-redux-toolkit-state.md
 *
 * Words you'll meet here:
 *  - action:   a plain object describing "what happened", e.g. { type: 'auth/logout' }
 *  - reducer:  a function (oldState, action) → newState. Redux Toolkit lets us write it as if
 *              we MUTATE `state`; a library called Immer turns that into a safe new copy.
 *  - thunk:    a function for ASYNC work (API calls). createAsyncThunk dispatches three actions
 *              for us: `pending` (started), `fulfilled` (success) and `rejected` (failed).
 */
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../../api/authApi';
import { loadToken } from '../../utils/storage';

/**
 * Builds a thunk "payload creator": call the API, return the useful `data`, or reject.
 * rejectWithValue(err) passes OUR error object ({ status, message, errors }) to the page,
 * so `dispatch(login(v)).unwrap()` throws it and the page can show err.message.
 */
const callApi =
  (apiFn) =>
  async (arg, { rejectWithValue }) => {
    try {
      const res = await apiFn(arg); // res = { success, message, data }
      return res.data; // becomes action.payload in the `fulfilled` case
    } catch (err) {
      return rejectWithValue(err); // becomes action.payload in the `rejected` case
    }
  };

// The first argument is the action "type" prefix; it shows up in Redux DevTools.
export const login = createAsyncThunk('auth/login', callApi(authApi.login));
export const register = createAsyncThunk('auth/register', callApi(authApi.register));
export const adminLogin = createAsyncThunk('auth/adminLogin', callApi(authApi.adminLogin));
export const googleLogin = createAsyncThunk('auth/googleLogin', callApi(authApi.googleLogin));
export const fetchMe = createAsyncThunk('auth/fetchMe', callApi(authApi.me));

/**
 * The starting state, as a FUNCTION ("lazy initial state"): Redux Toolkit calls it when the
 * store is created, not when this file is imported. So the token is read from localStorage
 * at the right moment (and tests can put a token in localStorage before creating a store).
 *
 * status:
 *  - 'checking' → we found a saved token and are asking the server who it belongs to (app start)
 *  - 'loading'  → a login/register request is running
 *  - 'idle'     → nothing is happening
 */
export const initialAuthState = () => {
  const token = loadToken();
  return { user: null, token, status: token ? 'checking' : 'idle' };
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  // Synchronous changes: each key becomes an action creator, e.g. logout() → { type: 'auth/logout' }
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null; // store/index.js notices this and removes the token from localStorage
      state.status = 'idle';
    },
    // Replace the user object (e.g. after the email is verified; later: after a profile edit)
    setUser(state, action) {
      state.user = action.payload;
    },
    // Replace only the token (change-password returns a fresh one, branch 12)
    setToken(state, action) {
      state.token = action.payload;
    },
    setSession(state, action) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.status = 'idle';
    },
  },
  // Reactions to actions defined OUTSIDE this slice's `reducers` (here: the thunks above)
  extraReducers: (builder) => {
    builder
      // App start: the saved token is valid → we now know the user
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'idle';
      })
      // The saved token is expired/invalid (or the server is unreachable) → start logged out
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.status = 'idle';
      });

    // login, register, adminLogin and googleLogin all answer { token, user },
    // so they share the same three reactions. A loop avoids writing them four times.
    [login, register, adminLogin, googleLogin].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = 'loading';
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.status = 'idle';
        })
        .addCase(thunk.rejected, (state) => {
          state.status = 'idle'; // the page shows the error; the state just stops "loading"
        });
    });
  },
});

export const { logout, setUser, setToken, setSession } = authSlice.actions;

/**
 * Logout = tell the server (optional: a JWT can't be "deleted" on the server) and then
 * forget the token locally. This is a hand-written THUNK: a function that receives
 * `dispatch`, so it can do async work and then dispatch normal actions.
 */
export const logoutUser = () => async (dispatch) => {
  try {
    await authApi.logout();
  } catch {
    // Even if the request fails (offline, token already expired) we still log out locally
  }
  dispatch(logout());
};

// Selectors = small functions that read one thing from the state. Components use them with
// useSelector(selectCurrentUser), so they don't depend on the exact shape of the state.
export const selectCurrentUser = (state) => state.auth.user;
export const selectAuthStatus = (state) => state.auth.status;

export default authSlice.reducer;
