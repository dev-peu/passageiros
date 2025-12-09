import { useEffect, useState } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons'; // Ícones do Expo
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
    const router = useRouter();
    const [senha, setSenha] = useState('');
    const [temBiometria, setTemBiometria] = useState(false);

    // Senha hardcoded para o Marcelo (depois podemos mudar)
    const SENHA_CORRETA = '1234';

    useEffect(() => {
        verificarCompatibilidadeBiometria();
    }, []);

    async function verificarCompatibilidadeBiometria() {
        // Verifica se o celular tem hardware de biometria e se tem digitais cadastradas
        const compativel = await LocalAuthentication.hasHardwareAsync();
        const temDigitais = await LocalAuthentication.isEnrolledAsync();

        if (compativel && temDigitais) {
            setTemBiometria(true);
            // Opcional: Tentar autenticar direto ao abrir o app
            autenticarBiometria();
        }
    }

    async function autenticarBiometria() {
        const resultado = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Acesso Passageiros',
            fallbackLabel: 'Usar senha',
        });

        if (resultado.success) {
            entrarNoApp();
        }
    }

    function validarSenha() {
        if (senha === SENHA_CORRETA) {
            entrarNoApp();
        } else {
            Alert.alert('Erro', 'Senha incorreta');
            setSenha('');
        }
    }

    function entrarNoApp() {
        // O 'replace' impede que ele volte pro login ao apertar "voltar"
        router.replace('/(tabs)/home');
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.logo}>Passageiros</Text>
                <Text style={styles.saudacao}>Olá, Marcelo</Text>
                <Text style={styles.instrucao}>Confirme sua identidade para continuar</Text>

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Digite sua senha"
                        placeholderTextColor="#999"
                        secureTextEntry
                        keyboardType="numeric"
                        value={senha}
                        onChangeText={setSenha}
                        maxLength={6}
                    />
                </View>

                <TouchableOpacity style={styles.btnEntrar} onPress={validarSenha}>
                    <Text style={styles.txtEntrar}>Acessar</Text>
                </TouchableOpacity>

                {temBiometria && (
                    <TouchableOpacity style={styles.btnBiometria} onPress={autenticarBiometria}>
                        <Ionicons name="finger-print" size={40} color="#007AFF" />
                        <Text style={styles.txtBiometria}>Usar Biometria</Text>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 30,
    },
    logo: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
        textAlign: 'center',
    },
    saudacao: {
        fontSize: 24,
        color: '#555',
        textAlign: 'center',
        marginBottom: 5,
    },
    instrucao: {
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        marginBottom: 40,
    },
    inputContainer: {
        marginBottom: 20,
    },
    input: {
        height: 55,
        backgroundColor: '#f0f0f0',
        borderRadius: 12,
        paddingHorizontal: 20,
        fontSize: 18,
        color: '#333',
        textAlign: 'center', // Senha centralizada fica elegante
    },
    btnEntrar: {
        backgroundColor: '#007AFF', // Azul padrão iOS
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    txtEntrar: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    btnBiometria: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    txtBiometria: {
        color: '#007AFF',
        fontSize: 14,
    },
});