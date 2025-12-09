import { useState, useEffect } from 'react'; // <--- Adicione useEffect
import {
    View, Text, TextInput, TouchableOpacity, Alert, StyleSheet,
    KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useRouter, useLocalSearchParams } from 'expo-router'; // <--- useLocalSearchParams
import { normalizarTexto } from '../../utils/format';

export default function FormPonto() {
    const db = useSQLiteContext();
    const router = useRouter();

    // Captura parâmetros se vierem da navegação (modo edição)
    const params = useLocalSearchParams();
    const idEdicao = params.id ? Number(params.id) : null;

    const [nome, setNome] = useState('');
    const [cep, setCep] = useState('');
    const [cidade, setCidade] = useState('');
    const [referencia, setReferencia] = useState('');
    const [loadingCep, setLoadingCep] = useState(false);

    // EFEITO: Carregar dados se for edição
    useEffect(() => {
        if (idEdicao) {
            carregarDadosPonto();
        }else{
            limpaFormulario()
        }
    }, [idEdicao]);

    function limpaFormulario() {
        setNome('');
        setCep('');
        setCidade('');
        setReferencia('');
    }

    async function carregarDadosPonto() {
        try {
            const result = await db.getFirstAsync<Ponto>('SELECT * FROM pontos WHERE id = ?', [idEdicao]);
            if (result) {
                setNome(result.nome);
                setCidade(result.cidade);
                setReferencia(result.referencia || '');
                // Não temos o CEP salvo, então deixamos em branco ou tentamos inferir se você salvar no futuro
            }
        } catch (error) {
            Alert.alert('Erro', 'Não foi possível carregar os dados.');
            router.back();
        }
    }

    async function buscarCep() {
        const cepLimpo = cep.replace(/\D/g, '');
        if (cepLimpo.length !== 8) return;
        setLoadingCep(true);
        try {
            const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
            const data = await response.json();
            if (!data.erro) {
                setCidade(data.localidade);
            } else {
                Alert.alert('Ops', 'CEP não encontrado.');
            }
        } catch (error) {
            // Silencioso
        } finally {
            setLoadingCep(false);
        }
    }

    async function handleSalvar() {
        if (!nome.trim()) return Alert.alert('Erro', 'Nome é obrigatório');
        if (!cidade.trim()) return Alert.alert('Erro', 'Cidade é obrigatória');

        try {
            const cidadeNormalizada = normalizarTexto(cidade);

            if (idEdicao) {
                // --- MODO UPDATE ---
                await db.runAsync(
                    'UPDATE pontos SET nome = ?, cidade = ?, referencia = ? WHERE id = ?',
                    [nome, cidadeNormalizada, referencia, idEdicao]
                );
                Alert.alert('Atualizado', 'Ponto alterado com sucesso!');
            } else {
                // --- MODO INSERT ---
                await db.runAsync(
                    'INSERT INTO pontos (nome, cidade, referencia) VALUES (?, ?, ?)',
                    [nome, cidadeNormalizada, referencia]
                );
                Alert.alert('Sucesso', 'Ponto cadastrado!');
            }

            router.push('/(tabs)/paradas'); // Volta para a lista anterior
        } catch (error) {
            console.log(error);
            Alert.alert('Erro', 'Falha ao salvar.');
        }
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <ScrollView style={styles.container}>
                <Text style={styles.titulo}>{idEdicao ? 'Editar Ponto' : 'Novo Ponto'}</Text>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nome do Ponto *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex: Ponto da Matriz"
                        value={nome} onChangeText={setNome}
                    />
                </View>

                {/* Campo de CEP para facilitar */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>CEP (Para preencher cidade)</Text>
                    <View style={{flexDirection: 'row', alignItems: 'center'}}>
                        <TextInput
                            style={[styles.input, {flex: 1}]}
                            placeholder="00000-000"
                            keyboardType="numeric"
                            maxLength={9}
                            value={cep} onChangeText={setCep}
                            onBlur={buscarCep}
                        />
                        {loadingCep && <ActivityIndicator style={{marginLeft: 10}} color="#007AFF"/>}
                    </View>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Cidade *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Cidade"
                        value={cidade} onChangeText={setCidade}
                        // Se quiser forçar o usuário a usar o CEP, pode bloquear aqui: editable={!loadingCep}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Referência</Text>
                    <TextInput
                        style={[styles.input, { height: 80 }]}
                        multiline
                        value={referencia} onChangeText={setReferencia}
                    />
                </View>

                <TouchableOpacity
                    style={[styles.btnSalvar, idEdicao && { backgroundColor: '#2196F3' }]}
                    onPress={handleSalvar}
                >
                    <Text style={styles.txtBtn}>
                        {idEdicao ? 'Salvar Alterações' : 'Cadastrar Ponto'}
                    </Text>
                </TouchableOpacity>

                <View style={{height: 50}} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 20, backgroundColor: '#fff'},
    titulo: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    subtitulo: { fontSize: 14, color: '#666', marginBottom: 30 },
    inputGroup: { marginBottom: 20 },
    label: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 5 },
    input: {
        backgroundColor: '#f9f9f9',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        padding: 15,
        fontSize: 16
    },
    hint: { fontSize: 12, color: '#888', marginTop: 4 },
    btnSalvar: {
        backgroundColor: '#FF9800', // Laranja para diferenciar do azul de passageiro
        padding: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10
    },
    txtBtn: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});