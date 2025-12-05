import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, RefreshControl, ActivityIndicator, SafeAreaView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import axios from 'axios';
import { API_ENDPOINTS_PHOTO } from '../src/config/apiClient';
import AuthService from '../src/services/AuthService';

interface Photo {
    id: number;
    file_uri: string;
    caption: string;
    created_at?: string;
}

export default function GalleryScreen() {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

    const loadPhotos = useCallback(async () => {
        try {
            setLoading(true);
            const token = await AuthService.getToken();
            console.debug('[Gallery] loadPhotos token:', token ? token.slice(0, 30) + '...' : 'NULL');
            
            if (!token) {
                console.warn('[Gallery] No token available');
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
            console.debug('[Gallery] Photos loaded:', response.data?.length || 0);
            if (Array.isArray(response.data)) {
                setPhotos(response.data);
            } else {
                setPhotos([]);
            }
        } catch (e: any) {
            console.warn('[Gallery] Failed to load photos', e.response?.status, e.response?.data || e.message);
            setPhotos([]);
        } finally {
            setLoading(false);
        }
    }, []);

    // Load photos ketika screen focused
    useFocusEffect(
        useCallback(() => {
            loadPhotos();
        }, [loadPhotos])
    );

    const deletePhoto = async (photoId: number) => {
        try {
            const token = await AuthService.getToken();
            if (!token) {
                console.warn('[Gallery] No token for delete');
                return;
            }

            await axios.delete(`${API_ENDPOINTS_PHOTO.deletePhoto}?id=${photoId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });

            setPhotos(photos.filter(p => p.id !== photoId));
            setSelectedPhoto(null);
            console.debug('[Gallery] Photo deleted successfully');
        } catch (e: any) {
            console.warn('[Gallery] Delete failed', e.response?.status, e.message);
        }
    };

    const renderPhotoDetail = () => {
        if (!selectedPhoto) return null;

        return (
            <View style={styles.detailOverlay}>
                <View style={styles.detailContainer}>
                    <TouchableOpacity 
                        style={styles.closeBtn}
                        onPress={() => setSelectedPhoto(null)}
                    >
                        <Text style={styles.closeBtnText}>✕</Text>
                    </TouchableOpacity>

                    <Image 
                        source={{ uri: selectedPhoto.file_uri }} 
                        style={styles.detailImage}
                    />

                    <View style={styles.detailInfo}>
                        {selectedPhoto.caption && (
                            <Text style={styles.detailCaption}>{selectedPhoto.caption}</Text>
                        )}
                        {selectedPhoto.created_at && (
                            <Text style={styles.detailDate}>
                                {new Date(selectedPhoto.created_at).toLocaleDateString('id-ID')}
                            </Text>
                        )}
                    </View>

                    <TouchableOpacity 
                        style={styles.deleteDetailBtn}
                        onPress={() => {
                            deletePhoto(selectedPhoto.id);
                        }}
                    >
                        <Text style={styles.deleteDetailBtnText}>Hapus Foto</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Galeri Foto</Text>
            </View>

            {loading && <ActivityIndicator size="large" color="#007bff" style={styles.loader} />}

            <FlatList
                data={photos}
                keyExtractor={(item) => String(item.id)}
                numColumns={2}
                scrollEnabled={true}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadPhotos(); setRefreshing(false); }} />}
                renderItem={({ item }) => (
                    <TouchableOpacity 
                        style={styles.photoWrapper}
                        onPress={() => setSelectedPhoto(item)}
                    >
                        <Image source={{ uri: item.file_uri }} style={styles.photoThumbnail} />
                        <View style={styles.photoOverlay}>
                            <Text style={styles.viewText}>Lihat</Text>
                        </View>
                        {item.caption && (
                            <Text style={styles.photoCaption} numberOfLines={1}>{item.caption}</Text>
                        )}
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Tidak ada foto di galeri</Text>
                    </View>
                }
                contentContainerStyle={photos.length === 0 ? styles.emptyContent : undefined}
            />

            {renderPhotoDetail()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#000',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
    },
    loader: {
        marginVertical: 20,
    },
    photoWrapper: {
        flex: 1,
        margin: 8,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#222',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 4,
    },
    photoThumbnail: {
        width: '100%',
        aspectRatio: 1,
    },
    photoOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: 0,
    },
    viewText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    photoCaption: {
        fontSize: 12,
        color: '#aaa',
        padding: 8,
        textAlign: 'center',
        backgroundColor: '#111',
    },
    detailOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    detailContainer: {
        width: '90%',
        maxHeight: '90%',
        backgroundColor: '#1a1a1a',
        borderRadius: 16,
        overflow: 'hidden',
        alignItems: 'center',
    },
    closeBtn: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#dc3545',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    closeBtnText: {
        fontSize: 24,
        color: '#fff',
        fontWeight: 'bold',
    },
    detailImage: {
        width: '100%',
        height: 400,
        marginTop: 0,
    },
    detailInfo: {
        padding: 16,
        width: '100%',
        alignItems: 'center',
    },
    detailCaption: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 8,
    },
    detailDate: {
        fontSize: 12,
        color: '#aaa',
    },
    deleteDetailBtn: {
        backgroundColor: '#dc3545',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
        marginBottom: 16,
    },
    deleteDetailBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyContent: {
        flexGrow: 1,
    },
    emptyText: {
        fontSize: 16,
        color: '#ccc',
        fontWeight: '500',
    },
});
