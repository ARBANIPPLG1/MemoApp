import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuth } from '../hooks/useAuth'; 
import { router } from 'expo-router';

export default function RegisterScreen() {
    const { register } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!username || !password || !confirmPassword) {
            Alert.alert("Error", "Semua kolom wajib diisi.");
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert("Error", "Password dan Konfirmasi Password tidak cocok.");
            return;
        }

        setLoading(true);
        try {
            const response = await register(username, password, confirmPassword);
            
            Alert.alert("Sukses", response.message); 
            router.back(); 
            
        } catch (error) {
            Alert.alert("Gagal Register", (error as Error).message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Daftar Akun Baru</Text>
            
            <TextInput 
                style={styles.input} 
                placeholder="Username" 
                value={username} 
                onChangeText={setUsername} 
                autoCapitalize="none" 
                editable={!loading}
            />
            <TextInput 
                style={styles.input} 
                placeholder="Password" 
                value={password} 
                onChangeText={setPassword} 
                secureTextEntry 
                editable={!loading}
            />
            <TextInput 
                style={styles.input} 
                placeholder="Konfirmasi Password" 
                value={confirmPassword} 
                onChangeText={setConfirmPassword} 
                secureTextEntry 
                editable={!loading}
            />

            <Button 
                title={loading ? "Mendaftar..." : "DAFTAR"} 
                onPress={handleRegister} 
                disabled={loading} 
            />
            
            <TouchableOpacity style={styles.backLink} onPress={() => router.back()} disabled={loading}>
                <Text style={styles.backText}>Kembali ke Login</Text>
            </TouchableOpacity>

            {loading && <ActivityIndicator size="small" color="#0000ff" style={{ marginTop: 15 }} />}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        justifyContent: 'center', 
        padding: 20, 
        backgroundColor: '#000'
    },
    title: { 
        fontSize: 28, 
        fontWeight: 'bold', 
        marginBottom: 30, 
        textAlign: 'center',
        color: '#fff'
    },
    input: { 
        height: 50, 
        borderColor: '#333', 
        borderWidth: 1, 
        marginBottom: 15, 
        paddingHorizontal: 15, 
        borderRadius: 8, 
        backgroundColor: '#1a1a1a',
        color: '#fff'
    },
    backLink: { 
        marginTop: 20, 
        alignItems: 'center' 
    },
    backText: { 
        color: '#007bff'
    }
});