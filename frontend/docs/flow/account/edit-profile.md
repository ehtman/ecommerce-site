# Edit profile – /account/profile (Profile details card)

A logged-in customer changes their name and/or phone and clicks "Save changes". The update is pessimistic: the store changes only after the server answers.

```mermaid
flowchart TD
    A["Customer edits Full name or Phone<br/>ProfilePage.jsx ProfileForm"] --> B{"isDirty?<br/>useForm defaultValues profileValues user"}
    B -->|No| BD["Save changes button disabled"]
    B -->|Yes| C["Click Save changes<br/>handleSubmit onSubmit"]
    C --> D{"zodResolver profileSchema valid?<br/>validators.js name, phone 03XXXXXXXXX or empty"}
    D -->|No| DE["Field errors under inputs<br/>no request sent"]
    D -->|Yes| E["userApi.updateProfile values<br/>api/authApi.js"]
    E --> F["api/axios.js request interceptor<br/>Authorization Bearer token"]
    F --> G["PUT /api/users/profile<br/>Backend: see docs in backend repo"]
    G --> H{"2xx response?"}
    H -->|Yes| S1["response interceptor returns res.data<br/>envelope success, message, data = user"]
    S1 --> S2["dispatch setUser res.data<br/>authSlice.js, Navbar shows new name"]
    S2 --> S3["reset profileValues res.data<br/>isDirty false, button disabled again"]
    S3 --> S4["toast.success res.message<br/>Profile updated"]
    H -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js logout + toast"]
    E2 -->|No| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> E5["catch: applyServerErrors err, setError<br/>utils/format.js field errors under inputs"]
    E5 --> E6["toast.error err.message"]
```

**Files involved:** `src/pages/customer/ProfilePage.jsx` (ProfileForm, onSubmit), `src/utils/validators.js` (profileSchema), `src/api/authApi.js` (userApi.updateProfile), `src/api/axios.js` (token and 401 interceptors, toApiError), `src/api/sessionExpired.js` (401 logout handler), `src/store/slices/authSlice.js` (setUser), `src/utils/format.js` (applyServerErrors).
