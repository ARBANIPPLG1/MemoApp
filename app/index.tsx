import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../hooks/useAuth';

export default function LoginScreen() {
    // Ambil fungsi login dari Auth Context
    const { login } = useAuth();
    
    // State untuk input dan loading
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    
    // Logika penanganan Login
    const handleLogin = async () => {
        if (!username || !password) {
            Alert.alert("Error", "Username dan Password wajib diisi.");
            return;
        }

        setLoading(true);
        try {
            await login(username, password);
            router.replace('/camera');
        } catch (error) {
            Alert.alert("Gagal Login", (error as Error).message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Masuk Aplikasi</Text>
            
            <TextInput 
                style={styles.input} 
                placeholder="Username" 
                value={username} 
                onChangeText={setUsername} 
                autoCapitalize="none" 
            />
            <TextInput 
                style={styles.input} 
                placeholder="Password" 
                value={password} 
                onChangeText={setPassword} 
                secureTextEntry 
            />

            <Button 
                title={loading ? "Memproses..." : "LOGIN"} 
                onPress={handleLogin} 
                disabled={loading} 
            />
            
            {/* Link Expo Router untuk navigasi ke halaman Register */}
            <Link href="/register" asChild>
                <TouchableOpacity style={styles.registerLink}>
                    <Text style={styles.registerText}>Belum punya akun? Daftar di sini.</Text>
                </TouchableOpacity>
            </Link>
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
    registerLink: { 
        marginTop: 20, 
        alignItems: 'center' 
    },
    registerText: { 
        color: '#007bff'
    }
});