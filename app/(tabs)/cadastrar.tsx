import { StyleSheet, Text, View, TouchableOpacity, Alert, DevSettings } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export default function CadastrosMenu() {
    const router = useRouter();

    async function exportarBanco() {
        try {
            // Tenta achar o banco na pasta padrão do SQLite (Android/iOS variam)
            const dbName = 'passageiros.db';
            let dbUri = FileSystem.documentDirectory + 'SQLite/' + dbName;

            // Verifica se existe
            const info = await FileSystem.getInfoAsync(dbUri);

            if (!info.exists) {
                // Se não achou na pasta SQLite, tenta na raiz (alguns iOS salvam aqui)
                dbUri = FileSystem.documentDirectory + dbName;
                const infoRaiz = await FileSystem.getInfoAsync(dbUri);

                if (!infoRaiz.exists) {
                    Alert.alert('Erro', 'Arquivo do banco não encontrado.\nNavegue pelo app para criar as tabelas.');
                    return;
                }
            }

            // Compartilha o arquivo encontrado
            await Sharing.shareAsync(dbUri, {
                dialogTitle: 'Exportar Banco de Dados',
                mimeType: 'application/x-sqlite3',
                UTI: 'public.database'
            });

        } catch (error) {
            console.log(error);
            Alert.alert('Erro', 'Falha ao exportar: ' + (error as any).message);
        }
    }

    async function resetarBanco() {
        Alert.alert(
            "Cuidado! 🗑️",
            "Isso vai apagar TODOS os passageiros e recriar as tabelas do zero. Tem certeza?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Apagar Tudo",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const dbName = 'passageiros.db';
                            // Tenta apagar nos dois locais possíveis (pasta SQLite e raiz)
                            const path1 = FileSystem.documentDirectory + 'SQLite/' + dbName;
                            const path2 = FileSystem.documentDirectory + dbName;

                            // O { idempotent: true } significa: "se o arquivo não existir, não dê erro, só segue"
                            await FileSystem.deleteAsync(path1, { idempotent: true });
                            await FileSystem.deleteAsync(path2, { idempotent: true });

                            Alert.alert(
                                "Banco Zerado!",
                                "O app será recarregado para aplicar a nova estrutura.",
                                [
                                    {
                                        text: "OK",
                                        onPress: () => DevSettings.reload() // Reinicia o app sozinho!
                                    }
                                ]
                            );
                        } catch (error) {
                            console.log(error);
                            Alert.alert('Erro', 'Não foi possível apagar o banco.');
                        }
                    }
                }
            ]
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.header}>O que deseja cadastrar?</Text>

            {/* Botão Passageiro */}
            <TouchableOpacity
                style={styles.card}
                onPress={() => router.push('/(tabs)/form-passageiro')}
            >
                <View style={[styles.iconBox, { backgroundColor: '#E3F2FD' }]}>
                    <Ionicons name="person-add" size={32} color="#007AFF" />
                </View>
                <View style={styles.content}>
                    <Text style={styles.title}>Novo Passageiro</Text>
                    <Text style={styles.subtitle}>Nome, telefone e endereço</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#ccc" />
            </TouchableOpacity>

            {/* Botão Ponto */}
            <TouchableOpacity
                style={styles.card}
                onPress={() => router.push('/(tabs)/form-parada')}
            >
                <View style={[styles.iconBox, { backgroundColor: '#FFF3E0' }]}>
                    <Ionicons name="location" size={32} color="#FF9800" />
                </View>
                <View style={styles.content}>
                    <Text style={styles.title}>Novo Ponto</Text>
                    <Text style={styles.subtitle}>Criar local de parada</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#ccc" />
            </TouchableOpacity>

            {/* --- ÁREA DE DEBUG (Só pra você) --- */}
            <View style={styles.debugArea}>
                <TouchableOpacity style={styles.debugBtn} onPress={exportarBanco}>
                    <Ionicons name="cloud-download-outline" size={20} color="#666" />
                    <Text style={styles.debugText}>Baixar Banco de Dados </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.debugBtn, { backgroundColor: '#FFEBEE', marginTop: 10 }]}
                    onPress={resetarBanco}
                >
                    <Ionicons name="trash-bin-outline" size={20} color="#D32F2F" />
                    <Text style={[styles.debugText, { color: '#D32F2F' }]}>
                        Resetar Banco (Apagar Tudo)
                    </Text>
                </TouchableOpacity>
            </View>


        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 20,
        paddingTop: 40,
    },
    header: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 20,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 16,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
    },
    iconBox: {
        width: 60,
        height: 60,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
        marginTop: 2,
    },
    // Estilos do Debug
    debugArea: {
        marginTop: 40,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        paddingTop: 20,
    },
    debugTitle: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#999',
        marginBottom: 10,
        textTransform: 'uppercase',
    },
    debugBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e0e0e0',
        padding: 12,
        borderRadius: 8,
        alignSelf: 'flex-start',
        gap: 8,
    },
    debugText: {
        color: '#555',
        fontWeight: '600',
    }
});