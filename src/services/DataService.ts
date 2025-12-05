import axios, { isAxiosError } from 'axios';
import { API_ENDPOINTS } from '../config/api';
import AuthService from './AuthService';


export interface Post {
    id: number;
    userId: number;
    title: string;
    body: string;
}

// Tipe data untuk respons dari API /me.php
export interface UserDetails {
    id: number;
    username: string;
}


const POSTS_URL = API_ENDPOINTS.posts;
const ME_URL = API_ENDPOINTS.me;

// --- Instance Axios dengan Interceptor untuk JWT ---
const authorizedApi = axios.create(); 

authorizedApi.interceptors.request.use(
    async (config) => {
        const token = await AuthService.getToken(); 
        try {
            const short = token ? (token.slice ? token.slice(0, 30) + '...' : token) : null;
            console.debug('[DataService] interceptor token ->', short);
        } catch {}

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        try {
            console.debug('[DataService] interceptor headers ->', config.headers ? { Authorization: config.headers.Authorization } : {});
        } catch {}
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// --- FUNGSI BISNIS (CRUD & ME) ---

/**
 * Mengambil detail pengguna dari /me.php (Digunakan oleh useAuth untuk verifikasi token saat startup)
 * @returns Promise<UserDetails>
 */
export const fetchMe = async (): Promise<UserDetails | null> => {
    try {
        const response = await authorizedApi.get<UserDetails>(ME_URL);
        return response.data;
    } catch (error) {
        console.warn('fetchMe gagal:', isAxiosError(error) ? error.response?.data?.message : error);
        return null;
    }
};

/**
 * Mengambil semua posts dari /api.php (GET)
 * @returns Promise<Post[]>
 */
export const fetchPosts = async (): Promise<Post[]> => {
    try {
        const response = await authorizedApi.get<Post[]>(POSTS_URL); 
        return response.data;
    } catch (error) {
        const message = isAxiosError(error) ? error.response?.data?.message || 'Gagal memuat data posts.' : 'Terjadi kesalahan jaringan.';
        throw new Error(message);
    }
};

/**
 * Membuat post baru ke /api.php (POST)
 * @param title Judul postingan
 * @param body Isi postingan
 * @returns Promise<{ message: string, id: number }>
 */
export const createPost = async (title: string, body: string): Promise<{ message: string, id: number }> => {
    try {
        const response = await authorizedApi.post(POSTS_URL, { title, body }); 
        return response.data;
    } catch (error) {
        const message = isAxiosError(error) ? error.response?.data?.message || 'Gagal membuat post.' : 'Terjadi kesalahan jaringan.';
        throw new Error(message);
    }
};

/**
 * Mengubah post yang sudah ada ke /api.php?id={postId} (PUT)
 */
export const updatePost = async (postId: number, title: string, body: string): Promise<{ message: string }> => {
    try {
        const response = await authorizedApi.put(`\${POSTS_URL}?id=\${postId}`, { title, body });
        return response.data;
    } catch (error) {
        const message = isAxiosError(error) ? error.response?.data?.message || 'Gagal mengubah post (Akses ditolak?).' : 'Terjadi kesalahan jaringan.';
        throw new Error(message);
    }
};

/**
 * Menghapus post dari /api.php?id={postId} (DELETE)
 */
export const deletePost = async (postId: number): Promise<{ message: string }> => {
    try {
        const response = await authorizedApi.delete(`\${POSTS_URL}?id=\${postId}`);
        return response.data;
    } catch (error) {
        const message = isAxiosError(error) ? error.response?.data?.message || 'Gagal menghapus post (Akses ditolak?).' : 'Terjadi kesalahan jaringan.';
        throw new Error(message);
    }
};

/**
 * Menyimpan metadata foto ke MySQL (via save_photo.php)
 */
export const savePhotoMetadata = async (fileUri: string, caption: string): Promise<{ message: string, id: number }> => {
    try {
        const SAVE_URL = API_ENDPOINTS.savePhoto;
        // Debug: tampilkan token (jika ada) dan endpoint yang akan dipanggil
        try {
            const token = await AuthService.getToken();
            console.debug('[DataService] savePhotoMetadata token ->', token ? (token.slice ? token.slice(0,30) + '...' : token) : null);
        } catch {}
        console.debug('[DataService] savePhotoMetadata url ->', SAVE_URL);
        const response = await authorizedApi.post(SAVE_URL, { file_uri: fileUri, caption });
        return response.data;
    } catch (error) {
        // Debug tambahan: tampilkan status & body respons server jika tersedia
        try {
            console.debug('[DataService] savePhotoMetadata error status ->', (error as any).response?.status);
            console.debug('[DataService] savePhotoMetadata error data ->', (error as any).response?.data);
        } catch {}

        const message = isAxiosError(error) ? error.response?.data?.message || 'Gagal menyimpan foto.' : 'Kesalahan jaringan.';
        throw new Error(message);
    }
};


export default {
    fetchMe,
    fetchPosts,
    createPost,
    updatePost,
    deletePost,
    savePhotoMetadata,
};