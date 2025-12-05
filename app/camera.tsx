import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCameraPermissions } from 'expo-camera';
import Camera from 'expo-camera/build/CameraView';
import * as FileSystem from 'expo-file-system/legacy';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, FlatList, Image, Modal, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { router } from 'expo-router';
import { API_ENDPOINTS_PHOTO } from '../src/config/apiClient';
import AuthService from '../src/services/AuthService';

// Lokasi permanen di internal storage aplikasi (dibentuk saat runtime)
const PHOTOS_SUBDIR = 'photos/';

interface Photo {
    id: number;
    file_uri: string;
    caption: string;
}

export default function CameraScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<React.ComponentRef<typeof Camera> | null>(null);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [facing, setFacing] = useState<'front' | 'back'>('back');
    const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('off');
    const [menuVisible, setMenuVisible] = useState(false);
    
    const loadPhotos = useCallback(async () => {
        try {
            setLoading(true);
            // Get token dari AuthService untuk mengirim Authorization header
            const token = await AuthService.getToken();
            console.debug('[Camera] loadPhotos token:', token ? (token.slice ? token.slice(0, 30) + '...' : token) : 'NULL');
            
            if (!token) {
                console.warn('[Camera] No token available for get_photos');
                setPhotos([]);
                setLoading(false);
                return;
            }
            
            const response = await axios.get(API_ENDPOINTS_PHOTO.getPhotos, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });
            console.debug('[Camera] get_photos response:', response.data);
            if (Array.isArray(response.data)) {
                setPhotos(response.data);
            } else {
                setPhotos([]);
            }
        } catch (e: any) {
            console.warn('[Camera] Failed load photos from server', e.response?.status, e.response?.data || e.message);
            setPhotos([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadPhotos();
        }, [loadPhotos])
    );

    useEffect(() => {
        try {
            console.log('Debug Camera import type:', typeof Camera, Camera);
            console.log('Debug FileSystem.documentDirectory:', FileSystem.documentDirectory);
        } catch (e) {
            console.warn('Debug log failed', e);
        }
    }, []);

    useEffect(() => {
        const base = FileSystem.documentDirectory ?? '';
        const dir = base + PHOTOS_SUBDIR;
        FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(console.error);
        loadPhotos();
    }, [loadPhotos]);

    const deletePhoto = async (photoId: number, fileUri: string) => {
        Alert.alert(
            'Hapus Foto',
            'Apakah Anda yakin ingin menghapus foto ini?',
            [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            // Hapus dari server jika ID ada
                            if (photoId) {
                                const token = await AuthService.getToken();
                                console.debug('[Camera] deletePhoto token:', token ? token.slice(0, 30) + '...' : 'NULL');
                                if (token) {
                                    await axios.delete(`${API_ENDPOINTS_PHOTO.deletePhoto}?id=${photoId}`, {
                                        headers: {
                                            'Authorization': `Bearer ${token}`,
                                            'Content-Type': 'application/json',
                                        }
                                    }).catch(e => console.warn('Server delete failed', e.response?.status, e.response?.data || e.message));
                                } else {
                                    console.warn('[Camera] No token available for delete_photo');
                                }
                            }
                            // Hapus dari local list
                            setPhotos(photos.filter(p => p.id !== photoId));
                            Alert.alert('Sukses', 'Foto berhasil dihapus.');
                        } catch (e) {
                            Alert.alert('Gagal', 'Tidak dapat menghapus foto.');
                            console.error(e);
                        }
                    }
                }
            ]
        );
    };

    const handleLogout = async () => {
        Alert.alert('Logout', 'Apakah Anda yakin ingin logout?', [
            { text: 'Batal', style: 'cancel' },
            {
                text: 'Logout',
                style: 'destructive',
                onPress: async () => {
                    await AuthService.removeToken();
                    router.replace('/');
                }
            }
        ]);
    };

    const takePicture = async () => {
        if (!cameraRef.current) return;

        try {
            const photo = await cameraRef.current.takePictureAsync();
            const fileName = Date.now() + '.jpg';
            const base = FileSystem.documentDirectory ?? '';
            const newUri = base + PHOTOS_SUBDIR + fileName;

            // 1. Pindahkan file dari cache ke folder permanen aplikasi
            await FileSystem.copyAsync({ from: photo.uri, to: newUri });

            // 2. Arahkan ke layar Review dengan URI baru (kirim sebagai query string)
            router.replace(`/review?uri=${encodeURIComponent(newUri)}`);

        } catch (e) {
            Alert.alert("Gagal Mengambil Foto", "Pastikan kamera berfungsi.");
            console.error(e);
        }
    };

    if (!permission) return <View />;
    if (!permission.granted) {
        return (
            <View style={styles.center}>
                <Text style={{ textAlign: 'center' }}>Kami memerlukan izin kamera.</Text>
                <Button onPress={requestPermission} title="Berikan Izin" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.top}> 
                <Camera 
                    style={styles.camera} 
                    facing={facing} 
                    enableTorch={flashMode === 'on'} 
                    ref={cameraRef} 
                />
                <View style={styles.cameraControlsContainer} pointerEvents="box-none">
                    <TouchableOpacity 
                        style={styles.controlButton}
                        onPress={() => setFlashMode(flashMode === 'off' ? 'on' : 'off')}
                    >
                        <MaterialIcons 
                            name={flashMode === 'on' ? 'flash-on' : 'flash-off'} 
                            size={28} 
                            color="#fff" 
                        />
                    </TouchableOpacity>

                    <View style={styles.captureButtonWrapper}>
                        <TouchableOpacity 
                            style={styles.captureButton} 
                            onPress={takePicture}
                        />
                    </View>

                    <TouchableOpacity 
                        style={styles.controlButton}
                        onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
                    >
                        <MaterialIcons name="flip-camera-android" size={28} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.historyContainer}>
                <View style={styles.historyHeader}>
                    <Text style={styles.historyTitle}>History</Text>
                    <TouchableOpacity 
                        style={styles.menuBtn}
                        onPress={() => setMenuVisible(true)}
                    >
                        <Text style={styles.menuBtnText}>⋯</Text>
                    </TouchableOpacity>
                </View>

                {loading && <ActivityIndicator size="large" color="#007bff" style={styles.loader} />}
                <FlatList
                    data={photos}
                    keyExtractor={(item) => String(item.id)}
                    horizontal={false}
                    numColumns={3}
                    scrollEnabled={true}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadPhotos(); setRefreshing(false); }} />}
                    renderItem={({ item }) => (
                        <View style={styles.thumbWrap}>
                            <TouchableOpacity 
                                style={styles.thumbContainer}
                                onPress={() => router.push(`/review?uri=${encodeURIComponent(item.file_uri)}`)}
                            >
                                <Image source={{ uri: item.file_uri }} style={styles.thumb} />
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.deleteBtn}
                                onPress={() => deletePhoto(item.id, item.file_uri)}
                            >
                                <Text style={styles.deleteBtnText}>✕</Text>
                            </TouchableOpacity>
                            {item.caption && <Text style={styles.caption}>{item.caption.slice(0, 20)}</Text>}
                        </View>
                    )}
                    ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>Tidak ada foto tersimpan.</Text></View>}
                />
            </View>

            <Modal
                visible={menuVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.menuContent}>
                        <TouchableOpacity 
                            style={styles.menuItem}
                            onPress={() => {
                                setMenuVisible(false);
                                router.push('/gallery');
                            }}
                        >
                            <Text style={styles.menuItemText}>Gallery</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={[styles.menuItem, styles.logoutItem]}
                            onPress={() => {
                                setMenuVisible(false);
                                handleLogout();
                            }}
                        >
                            <Text style={styles.menuItemText}>Logout</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={styles.menuItem}
                            onPress={() => setMenuVisible(false)}
                        >
                            <Text style={styles.menuItemText}>Tutup</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#1a1a1a' },
    top: { flex: 2 },
    camera: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    cameraControlsContainer: {
        position: 'absolute',
        bottom: 40,
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    controlButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    controlButtonText: {
        fontSize: 24,
        color: '#fff',
    },
    captureButtonWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    captureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        borderWidth: 5,
        borderColor: '#ffd700',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 12,
    },
    historyContainer: { 
        flex: 1, 
        backgroundColor: '#000', 
        paddingTop: 16, 
        paddingHorizontal: 12,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
    },
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingHorizontal: 8,
    },
    historyTitle: { 
        fontSize: 18, 
        fontWeight: '700', 
        color: '#fff',
    },
    headerButtonsContainer: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
    },
    testBtn: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: '#28a745',
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    } as any,
    testBtnText: {
        fontSize: 12,
        color: '#fff',
        fontWeight: '600',
    },
    loader: {
        marginVertical: 20,
    },
    thumbWrap: { 
        flex: 1, 
        alignItems: 'center', 
        justifyContent: 'center',
        margin: 6,
        position: 'relative',
    },
    thumbContainer: {
        width: '100%',
        aspectRatio: 1,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#ddd',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    } as any,
    thumb: { 
        width: '100%', 
        height: '100%', 
    },
    deleteBtn: {
        position: 'absolute',
        top: -8,
        right: -8,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#dc3545',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 10,
    } as any,
    deleteBtnText: {
        fontSize: 18,
        color: '#fff',
        fontWeight: 'bold',
    },
    caption: {
        fontSize: 11,
        color: '#aaa',
        marginTop: 4,
        textAlign: 'center',
        fontStyle: 'italic',
    },
    empty: { 
        padding: 40, 
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: '#ccc',
        fontSize: 14,
        fontWeight: '500',
    },
    menuBtn: {
        padding: 8,
        paddingRight: 0,
    },
    menuBtnText: {
        fontSize: 24,
        color: '#fff',
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    menuContent: {
        backgroundColor: '#000',
        paddingBottom: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 16,
    },
    menuItem: {
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
    },
    logoutItem: {
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    menuItemText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});