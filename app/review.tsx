import React, { useState, useEffect } from 'react';
import { View, Image, StyleSheet, Alert, ActivityIndicator, Text, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as MediaLibrary from 'expo-media-library';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import axios from 'axios';
import { API_ENDPOINTS_PHOTO } from '../src/config/apiClient';
import AuthService from '../src/services/AuthService';

export default function ReviewScreen() {
    const params = useLocalSearchParams();
    const { uri, id } = params as any;
    const [loading, setLoading] = useState(false);
    const [isNewPhoto, setIsNewPhoto] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (id && !Array.isArray(id)) {
            setIsNewPhoto(false);
        }
    }, [id]);

    if (!uri || Array.isArray(uri)) {
        return <View style={styles.center}><Text>URI Foto tidak ditemukan.</Text></View>;
    }
    
    // --- FUNGSI SIMPAN KE APLIKASI ---
    const handleSaveToApp = async () => {
        try {
            setLoading(true);
            const token = await AuthService.getToken();
            
            if (!token) {
                Alert.alert('Error', 'Token tidak ditemukan. Silakan login ulang.');
                return;
            }

            // Upload foto ke server
            await axios.post(API_ENDPOINTS_PHOTO.savePhoto, 
                { 
                    file_uri: uri,
                    caption: message || '',
                },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            Alert.alert('Sukses', 'Foto berhasil disimpan ke aplikasi!');
            router.replace('/camera');
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Terjadi kesalahan saat menyimpan foto';
            Alert.alert('Gagal Simpan', message);
        } finally {
            setLoading(false);
        }
    };

    // --- FUNGSI DOWNLOAD KE GALERI ---
    const handleDownloadToDevice = async () => {
        try {
            setLoading(true);
            const { status } = await MediaLibrary.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Izin Ditolak", "Kami perlu izin untuk menyimpan ke Galeri.");
                setLoading(false);
                return;
            }

            await MediaLibrary.saveToLibraryAsync(uri);
            Alert.alert("Sukses", "Foto berhasil diunduh ke Galeri!");
        } catch (error) {
            const message = (error as Error).message ?? String(error);
            if (message.includes('AUDIO') || message.includes('AndroidManifest')) {
                Alert.alert(
                    'Izin Tidak Tersedia',
                    'Permintaan izin media gagal pada perangkat ini. Untuk menguji fungsi penyimpanan penuh pada Android, buat development build atau tambahkan permission yang diperlukan ke konfigurasi Android.\n\nPanduan singkat:\n1) Tambahkan ke `app.json` di bawah `expo.android.permissions`: `["RECORD_AUDIO"]` jika modul meminta audio.\n2) Atau buat development build: https://docs.expo.dev/develop/development-builds/create-a-build'
                );
            } else {
                Alert.alert('Gagal Unduh', message);
            }
        } finally {
            setLoading(false);
        }
    };

    // --- FUNGSI HAPUS FOTO ---
    const handleDeletePhoto = async () => {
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
                            if (!isNewPhoto && id && !Array.isArray(id)) {
                                const token = await AuthService.getToken();
                                if (token) {
                                    await axios.delete(`${API_ENDPOINTS_PHOTO.deletePhoto}?id=${id}`, {
                                        headers: {
                                            'Authorization': `Bearer ${token}`,
                                        }
                                    });
                                }
                            }
                            Alert.alert('Sukses', 'Foto berhasil dihapus.');
                            router.replace('/camera');
                        } catch {
                            Alert.alert('Gagal', 'Tidak dapat menghapus foto.');
                        }
                    }
                }
            ]
        );
    };

    // --- UI UNTUK FOTO BARU ---
    if (isNewPhoto) {
        return (
            <View style={styles.container}>
                <ScrollView 
                    style={styles.contentWrapper} 
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.imageContainer}>
                        <Image source={{ uri }} style={styles.image} />
                    </View>
                    
                    <View style={styles.captionInputWrapper}>
                        <TextInput
                            style={styles.captionInputField}
                            placeholder="Add a message"
                            placeholderTextColor="#999"
                            value={message}
                            onChangeText={setMessage}
                            maxLength={500}
                            multiline={true}
                        />
                        <View style={styles.charCountBadge}>
                            <Text style={styles.charCountBadgeText}>{message.length}</Text>
                        </View>
                    </View>
                </ScrollView>

                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity onPress={() => router.replace('/camera')} style={[styles.circleIconBtn, styles.sendBtn]}>
                        <MaterialIcons name="close" size={28} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.circleIconBtn, styles.sendBtn]}
                        onPress={handleSaveToApp}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" size="large" />
                        ) : (
                            <MaterialIcons name="send" size={28} color="#fff" />
                        )}
                    </TouchableOpacity>
                </View>

                <TouchableOpacity 
                    style={styles.downloadBtnBottom}
                    onPress={handleDownloadToDevice}
                    disabled={loading}
                >
                    <Text style={styles.downloadBtnText}>Download</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // --- UI UNTUK FOTO DARI HISTORY ---
    return (
        <View style={styles.container}>
            <View style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.historyImage} />
            </View>
            
            <TouchableOpacity
                style={[styles.button, styles.downloadBtn]}
                onPress={handleDownloadToDevice}
                disabled={loading}
                activeOpacity={0.8}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                ) : (
                    <Text style={styles.buttonText}>Unduh ke Perangkat</Text>
                )}
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.button, styles.deleteBtn]}
                onPress={handleDeletePhoto}
                disabled={loading}
                activeOpacity={0.8}
            >
                <Text style={styles.buttonText}>Hapus Foto</Text>
            </TouchableOpacity>

            {loading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={styles.loadingText}>Memproses...</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        padding: 16, 
        backgroundColor: '#1a1a1a',
    },
    center: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center' 
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        paddingTop: 12,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#fff',
    },
    closeIcon: {
        fontSize: 28,
        color: '#fff',
        fontWeight: 'bold',
    },
    contentWrapper: {
        flex: 1,
        marginBottom: 24,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1.2,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#333',
        marginBottom: 20,
        justifyContent: 'flex-end',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    captionDisplayWrapper: {
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    captionDisplay: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    captionDisplayText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
        textAlign: 'center',
    },
    captionInputWrapper: {
        paddingHorizontal: 16,
        marginBottom: 20,
        position: 'relative',
    },
    captionInputField: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingRight: 50,
        color: '#fff',
        fontSize: 16,
        minHeight: 50,
        maxHeight: 120,
        textAlignVertical: 'top',
    } as any,
    charCountBadge: {
        position: 'absolute',
        right: 24,
        top: 12,
        backgroundColor: '#007bff',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        minWidth: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    charCountBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    messageInputWrapper: {
        backgroundColor: '#1a1a1a',
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        borderTopColor: '#333',
        borderTopWidth: 1,
        gap: 12,
    },
    captionInput: {
        flex: 1,
        backgroundColor: 'transparent',
        color: '#fff',
        fontSize: 16,
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: 8,
    },
    sendMessageBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#007bff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    sendMessageIcon: {
        fontSize: 20,
        color: '#fff',
        fontWeight: 'bold',
    },
    historyImage: {
        width: '100%',
        height: 350,
        resizeMode: 'cover',
    },
    messageBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        marginBottom: 20,
    },
    circleIconBtn: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#444',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    sendBtn: {
        backgroundColor: '#666',
    },
    circleIconText: {
        fontSize: 24,
        color: '#999',
        fontWeight: '600',
    },
    downloadBtnBottom: {
        backgroundColor: '#333',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    downloadBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    imageWrapper: {
        marginBottom: 24,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
    input: { 
        height: 56, 
        borderColor: '#e0e0e0', 
        borderWidth: 1, 
        marginBottom: 20, 
        paddingHorizontal: 16,
        borderRadius: 12, 
        backgroundColor: '#fff',
        fontSize: 16,
        color: '#1a1a1a',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    button: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
        elevation: 4,
    },
    primaryBtn: {
        backgroundColor: '#007bff',
    },
    secondaryBtn: {
        backgroundColor: '#28a745',
    },
    downloadBtn: {
        backgroundColor: '#28a745',
    },
    deleteBtn: {
        backgroundColor: '#dc3545',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
        borderRadius: 12,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#fff',
        fontWeight: '600',
    },
});