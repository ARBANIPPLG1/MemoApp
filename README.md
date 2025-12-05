# MemoApp - Dokumentasi Aplikasi

## 📱 Overview

**MemoApp** adalah aplikasi mobile berbasis React Native dan Expo yang memungkinkan pengguna untuk:
- Membuat akun dan login
- Mengambil foto menggunakan kamera
- Mereview dan mengedit foto sebelum disimpan
- Menyimpan foto ke server dengan caption
- Melihat galeri foto yang telah disimpan
- Menghapus foto dari galeri

---

## 🏗️ Arsitektur Aplikasi

```
MemoApp/
├── app/                          # Layar & routing (Expo Router)
│   ├── _layout.tsx              # Root layout dengan auth management
│   ├── (tabs)/                  # Tab navigator (setelah login)
│   │   ├── _layout.tsx
│   │   ├── explore.tsx
│   ├── index.tsx                # Login screen
│   ├── register.tsx             # Register screen
│   ├── camera.tsx               # Camera & photo list
│   ├── review.tsx               # Photo review & edit
│   ├── gallery.tsx              # Photo gallery
│   └── modal.tsx
├── hooks/
│   └── useAuth.tsx              # Auth context & state management
├── src/
│   ├── config/
│   │   ├── api.js               # API endpoints
│   │   └── apiClient.ts         # API client config
│   ├── services/
│   │   ├── AuthService.js       # Authentication logic
│   │   └── DataService.ts       # API calls
│   └── types/
│       └── expo-*.d.ts          # TypeScript definitions
```

---

## 🔐 Alur Autentikasi

### 1. **Saat Aplikasi Pertama Kali Dibuka**

```
Startup
  ↓
App memeriksa AsyncStorage untuk token
  ↓
┌─────────────────────────────────────────┐
│ Apakah token ada & valid?               │
└─────────────────────────────────────────┘
  ↓                                   ↓
  YES                                 NO
  ↓                                   ↓
fetchMe() untuk verifikasi      Set isFirstRun = true
  ↓                                   ↓
User data loaded          Tampilkan Login Screen
  ↓                                   ↓
Arahkan ke Camera          User dapat Login/Register
```

### 2. **Login/Register**

```
Login Screen (index.tsx)
  ↓
User input username & password
  ↓
handleLogin() dipanggil
  ↓
AuthService.login() → API /auth.php
  ↓
┌─────────────────────────────┐
│ Login berhasil?             │
└─────────────────────────────┘
  ↓                         ↓
  YES                       NO
  ↓                         ↓
Token disimpan di        Tampilkan error alert
AsyncStorage
  ↓
router.replace('/camera')
```

---

## 📸 Alur Pengambilan Foto

### 1. **Camera Screen (camera.tsx)**

```
Camera Screen
  ↓
Tampilkan live camera feed
  ↓
┌──────────────────────────────┐
│ User aksi?                   │
└──────────────────────────────┘
  ├─ Ambil Foto → takePicture()
  │
  ├─ Lihat Galeri → router.push('/gallery')
  │
  ├─ Ganti Kamera → setFacing(front/back)
  │
  └─ Flash Mode → setFlashMode(on/off/auto)
```

### 2. **takePicture() - Proses Pengambilan Foto**

```
takePicture()
  ↓
Capture frame dari camera
  ↓
Simpan ke FileSystem.documentDirectory
  ↓
Dapatkan URI file
  ↓
router.push('/review', { uri, id: generateId() })
```

### 3. **Review Screen (review.tsx)**

```
Review Screen
  ↓
Tampilkan preview foto
  ↓
User dapat input caption/memo
  ↓
┌──────────────────────────────┐
│ User aksi?                   │
└──────────────────────────────┘
  ├─ Simpan ke Server
  │    ↓
  │    handleSaveToApp()
  │    ↓
  │    API POST /save_photo.php
  │    ↓
  │    Upload photo + caption
  │    ↓
  │    router.back() ke Camera
  │
  └─ Batal
       ↓
       router.back() ke Camera
```

---

## 🖼️ Alur Galeri Foto

### 1. **Gallery Screen (gallery.tsx)**

```
Gallery Screen
  ↓
useFocusEffect() → loadPhotos()
  ↓
GET /get_photos.php (dengan Authorization header)
  ↓
Render foto dalam grid 2 kolom
  ↓
┌──────────────────────────┐
│ User aksi?               │
└──────────────────────────┘
  ├─ Tap foto → Tampilkan detail overlay
  │    ├─ Lihat full image
  │    ├─ Lihat caption & tanggal
  │    └─ Hapus foto
  │
  ├─ Swipe refresh → loadPhotos()
  │
  └─ Tombol Kembali → router.back()
```

### 2. **Delete Photo**

```
Hapus Foto (dari detail overlay)
  ↓
DELETE /delete_photo.php?id={photoId}
  ↓
Photo dihapus dari server
  ↓
Update state lokal
  ↓
Tutup overlay
```

---

## 🔑 Auth Context & State Management

### **useAuth() Hook (hooks/useAuth.tsx)**

#### State:
- `user` - User data (id, username)
- `isLoading` - Loading state saat pengecekan token
- `isFirstRun` - Flag pertama kali aplikasi dijalankan

#### Functions:
- `login(username, password)` - Login user
- `register(username, password, confirmPassword)` - Register akun baru
- `logout()` - Logout & hapus token
- `markFirstRunComplete()` - Mark first run selesai

#### Flow:
```
useEffect() → loadToken()
  ↓
1. Cek AsyncStorage untuk 'hasRun' flag
2. Cek AsyncStorage untuk token
3. Jika token ada → verifikasi dengan fetchMe()
4. Jika fetchMe() gagal → hapus token & set isFirstRun = true
5. Set isLoading = false
```

---

## 🌐 API Integration

### **Endpoints yang Digunakan**

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/auth.php` | POST | Login/Register | ❌ |
| `/me.php` | GET | Ambil data user saat ini | ✅ |
| `/get_photos.php` | GET | Ambil daftar foto user | ✅ |
| `/save_photo.php` | POST | Simpan foto baru | ✅ |
| `/delete_photo.php` | DELETE | Hapus foto | ✅ |

### **Authorization**

Semua endpoint yang memerlukan auth menggunakan **JWT Token** di header:

```
Authorization: Bearer {token}
```

Token disimpan di AsyncStorage dan diambil saat membuat request.

---

## 📱 Alur Lengkap User Journey

```
1. STARTUP
   └─ App memeriksa token & session

2. LOGIN/REGISTER
   ├─ Jika belum login → Tampilkan index.tsx (login screen)
   ├─ Jika ada akun → Login dengan credentials
   └─ Jika belum ada akun → Daftar akun baru

3. CAMERA
   ├─ Tampilkan live camera feed
   ├─ Ambil foto → Review
   ├─ Atau lihat galeri existing

4. REVIEW FOTO
   ├─ Preview foto hasil capture
   ├─ Input caption/memo
   ├─ Simpan ke server
   └─ Kembali ke camera

5. GALERI
   ├─ Lihat semua foto yang telah disimpan
   ├─ Tap foto untuk lihat detail
   ├─ Hapus foto jika diperlukan
   └─ Kembali ke camera

6. LOGOUT
   └─ Token dihapus → Kembali ke login screen
```

---

## 🛠️ Teknologi yang Digunakan

### **Framework & Libraries**
- **React Native** - UI framework
- **Expo** - Development & deployment
- **Expo Router** - Navigation & routing
- **TypeScript** - Type safety

### **Camera & Media**
- `expo-camera` - Akses kamera device
- `expo-media-library` - Media library integration
- `expo-file-system` - File storage

### **HTTP & API**
- `axios` - HTTP client
- `AsyncStorage` - Local storage

### **Authentication**
- **JWT Token** - Token-based auth
- **AsyncStorage** - Token persistence

---

## 🔧 Setup & Konfigurasi

### **API Configuration**

Edit `src/config/api.js`:

```javascript
export const BASE_URL = 'http://192.168.1.5/react-mysql-api';

export const API_ENDPOINTS = {
    auth: `${BASE_URL}/auth.php`,
    posts: `${BASE_URL}/api.php`,
    me: `${BASE_URL}/me.php`,
    savePhoto: `${BASE_URL}/save_photo.php`,
};
```

**Ubah IP sesuai dengan IP server Anda!**

### **Running Aplikasi**

```bash
# Install dependencies
npm install

# Start development server
npx expo start

# Scan QR code dengan Expo Go app
```

---

## 📋 File Penting

### **Root Layout**
- `app/_layout.tsx` - Manage auth flow & routing logic

### **Authentication**
- `hooks/useAuth.tsx` - Auth state & context provider
- `src/services/AuthService.js` - Token management

### **Screens**
- `app/index.tsx` - Login screen
- `app/register.tsx` - Register screen
- `app/camera.tsx` - Camera & photo management
- `app/review.tsx` - Photo review & edit
- `app/gallery.tsx` - Photo gallery

### **API & Config**
- `src/config/api.js` - API endpoints
- `src/services/DataService.ts` - API calls

---

## 📝 Catatan Developer

1. **Async Storage** menyimpan:
   - `hasRun` - Flag untuk menandai first run
   - Token JWT di keychain/secure storage

2. **Error Handling** dilakukan di:
   - `useAuth.tsx` - Auth error handling
   - `camera.tsx` - Photo capture error handling
   - `review.tsx` - Save photo error handling

3. **Logging** untuk debug:
   - `[AUTH]` - Authentication flow
   - `[Camera]` - Camera operations
   - `[Gallery]` - Gallery operations

---

**Version:** 1.0.0  
**Last Updated:** December 2024
