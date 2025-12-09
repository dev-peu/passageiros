import { useState, useEffect } from 'react'; // Adicionado useEffect
import {
    View, Text, TextInput, TouchableOpacity, Alert, StyleSheet, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, FlatList
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useRouter, useLocalSearchParams } from 'expo-router'; // Adicionado useLocalSearchParams
import { Ionicons } from '@expo/vector-icons';
import { normalizarTexto } from '../../utils/format';
import { Modal } from 'react-native';

export default function FormPassageiro() {
    const db = useSQLiteContext();
    const router = useRouter();

    // 1. Recebe parâmetros da navegação (se vier da lista para editar)
    const params = useLocalSearchParams();
    const idPassageiro = params.id ? String(params.id) : null;
    const isEditing = !!idPassageiro; // Variável auxiliar para saber se é edição

    // Estados do Formulário
    const [nome, setNome] = useState('');
    const [telefone, setTelefone] = useState('');

    // Estados de Endereço
    const [cep, setCep] = useState('');
    const [logradouro, setLogradouro] = useState('');
    const [numero, setNumero] = useState('');
    const [bairro, setBairro] = useState('');
    const [cidade, setCidade] = useState('');
    const [complemento, setComplemento] = useState('');

    const [pontoId, setPontoId] = useState(null);
    const [pontoNome, setPontoNome] = useState('');
    const [listaPontos, setListaPontos] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [buscandoCep, setBuscandoCep] = useState(false);

    // 2. Carregar dados se for EDIÇÃO
    useEffect(() => {
        if (idPassageiro) {
            // Se tem ID, carrega os dados do banco
            carregarDadosPassageiro();
        } else {
            // Se NÃO tem ID (é novo cadastro), zera tudo
            limparFormulario();
        }
    }, [idPassageiro]);

    function limparFormulario() {
        setNome('');
        setTelefone('');
        setCep('');
        setLogradouro('');
        setNumero('');
        setBairro('');
        setCidade('');
        setComplemento('');
        setPontoId(null);
        setPontoNome('');
    }

    async function carregarDadosPassageiro() {
        try {
            // Buscamos o passageiro e fazemos um JOIN (ou busca separada) para saber o nome do ponto atual dele
            const result: any = await db.getFirstAsync(`
                SELECT p.*, pt.nome as nome_ponto 
                FROM passageiros p
                LEFT JOIN pontos pt ON p.ponto_id = pt.id
                WHERE p.id = ?
            `, [idPassageiro]);

            if (result) {
                setNome(result.nome);
                setTelefone(result.telefone);
                setCep(result.cep);
                setLogradouro(result.logradouro);
                setNumero(result.numero);
                setBairro(result.bairro);
                setCidade(result.cidade);
                setComplemento(result.complemento);

                if (result.ponto_id) {
                    setPontoId(result.ponto_id);
                    setPontoNome(result.nome_ponto || 'Ponto não encontrado');
                }

                // Atualiza o título da navegação (opcional)
                router.setParams({ title: 'Editar Passageiro' });
            }
        } catch (error) {
            console.log(error);
            Alert.alert('Erro', 'Não foi possível carregar os dados.');
        }
    }

    async function carregarPontosDaCidade() {
        if (!cidade) return Alert.alert('Atenção', 'Preencha a cidade primeiro.');
        const cidadeBusca = normalizarTexto(cidade);

        try {
            const result = await db.getAllAsync(
                'SELECT * FROM pontos WHERE cidade = ? ORDER BY nome',
                [cidadeBusca]
            );
            setListaPontos(result as any);
            setModalVisible(true);
        } catch (e) {
            console.log(e);
        }
    }

    async function buscarCep() {
        const cepLimpo = cep.replace(/\D/g, '');
        if (cepLimpo.length !== 8) return;

        setBuscandoCep(true);
        try {
            const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
            const data = await response.json();

            if (data.erro) {
                Alert.alert('Erro', 'CEP não encontrado.');
                return;
            }
            setLogradouro(data.logradouro);
            setBairro(data.bairro);
            setCidade(data.localidade);
        } catch (error) {
            Alert.alert('Erro', 'Falha ao buscar CEP.');
        } finally {
            setBuscandoCep(false);
        }
    }

    async function handleSalvar() {
        if (!nome.trim()) return Alert.alert('Atenção', 'Nome é obrigatório');
        if (!cidade.trim()) return Alert.alert('Atenção', 'Cidade é obrigatória.');

        const cidadeNormalizada = normalizarTexto(cidade);

        try {
            if (isEditing) {
                // --- LÓGICA DE ATUALIZAR (UPDATE) ---
                await db.runAsync(`
                    UPDATE passageiros SET 
                        nome = ?, telefone = ?, cep = ?, logradouro = ?, 
                        numero = ?, complemento = ?, bairro = ?, cidade = ?, ponto_id = ?
                    WHERE id = ?
                `, [
                    nome, telefone, cep, logradouro, numero,
                    complemento, bairro, cidadeNormalizada, pontoId, idPassageiro
                ]);
                Alert.alert('Sucesso', 'Dados atualizados!');
            } else {
                // --- LÓGICA DE CRIAR (INSERT) ---
                // Corrigido: Adicionado ponto_id que faltava
                setTelefone(`+55` + telefone)
                await db.runAsync(`
                    INSERT INTO passageiros (
                        nome, telefone, cep, logradouro, numero,
                        complemento, bairro, cidade, ponto_id
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    nome, telefone, cep, logradouro, numero,
                    complemento, bairro, cidadeNormalizada, pontoId
                ]);
                Alert.alert('Sucesso', 'Passageiro cadastrado!');
            }

            router.back(); // Volta para a tela anterior
        } catch (error) {
            console.log(error);
            Alert.alert('Erro', 'Falha ao salvar no banco.');
        }
    }

    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: '#fff' }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={100}
        >
            <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: 200}}>
                <Text style={styles.sectionTitle}>
                    {isEditing ? 'Editar Passageiro' : 'Dados Pessoais'}
                </Text>

                <Text style={styles.label}>Nome Completo *</Text>
                <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Ex: Maria Silva" />

                <Text style={styles.label}>Telefone (WhatsApp)</Text>
                <TextInput
                    style={styles.input}
                    value={telefone}
                    onChangeText={setTelefone}
                    keyboardType="phone-pad"
                    placeholder="(11)99999-9999"
                    maxLength={14}
                />

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Endereço</Text>

                <Text style={styles.label}>CEP (Preenchimento Automático)</Text>
                <View style={styles.row}>
                    <TextInput
                        style={[styles.input, { flex: 1 }]}
                        value={cep}
                        onChangeText={setCep}
                        keyboardType="numeric"
                        maxLength={9}
                        placeholder="00000-000"
                        onBlur={buscarCep}
                    />
                    {buscandoCep && <ActivityIndicator style={{ marginLeft: 10 }} color="#007AFF" />}
                </View>

                {/* CORREÇÃO IMPORTANTE: Mudei defaultValue para value para permitir edição */}
                <View style={styles.row}>
                    <View style={{ flex: 2, marginRight: 10 }}>
                        <Text style={styles.label}>Cidade</Text>
                        <TextInput style={[styles.input]} value={cidade} onChangeText={setCidade} />
                    </View>
                    <View style={{ flex: 2 }}>
                        <Text style={styles.label}>Bairro</Text>
                        <TextInput style={[styles.input]} value={bairro} onChangeText={setBairro} />
                    </View>
                </View>

                <Text style={styles.label}>Logradouro (Rua/Av)</Text>
                <TextInput style={styles.input} value={logradouro} onChangeText={setLogradouro} />

                <View style={styles.row}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                        <Text style={styles.label}>Número</Text>
                        <TextInput style={styles.input} value={numero} onChangeText={setNumero} />
                    </View>
                    <View style={{ flex: 2 }}>
                        <Text style={styles.label}>Complemento</Text>
                        <TextInput style={styles.input} value={complemento} onChangeText={setComplemento} />
                    </View>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Ponto de Parada</Text>
                    <TouchableOpacity
                        style={styles.selectBtn}
                        onPress={carregarPontosDaCidade}
                    >
                        <Text style={{ color: pontoNome ? '#000' : '#999' }}>
                            {pontoNome || 'Toque para selecionar um ponto...'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.btnSalvar} onPress={handleSalvar}>
                    <Text style={styles.txtBtn}>
                        {isEditing ? 'Salvar Alterações' : 'Cadastrar Passageiro'}
                    </Text>
                </TouchableOpacity>

                {/* MODAL DE PONTOS (Mesmo código) */}
                <Modal
                    visible={modalVisible}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Pontos em {cidade}</Text>
                            <FlatList
                                data={listaPontos}
                                keyExtractor={(item: any) => String(item.id)}
                                ListEmptyComponent={<Text style={{padding: 20}}>Nenhum ponto encontrado.</Text>}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={styles.modalItem}
                                        onPress={() => {
                                            setPontoId(item.id);
                                            setPontoNome(item.nome);
                                            setModalVisible(false);
                                        }}
                                    >
                                        <Ionicons name="location" size={20} color="#FF9800" />
                                        <Text style={styles.modalItemText}>{item.nome}</Text>
                                    </TouchableOpacity>
                                )}
                            />
                            <TouchableOpacity
                                style={styles.modalClose}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={{color: 'red', fontWeight: 'bold'}}>Cancelar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
                <View style={{ height: 50 }} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 20, backgroundColor: '#fff' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#007AFF', marginTop: 10, marginBottom: 15 },
    label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 5, marginTop: 10 },
    input: { backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, fontSize: 16 },
    readOnly: { backgroundColor: '#eee', color: '#666' },
    row: { flexDirection: 'row', alignItems: 'center' },
    divider: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
    btnSalvar: { backgroundColor: '#007AFF', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 30 },
    txtBtn: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    pontoContainer: { marginTop: 15, padding: 15, backgroundColor: '#FFF8E1', borderRadius: 8, borderWidth: 1, borderColor: '#FFE082' },
    hint: { fontSize: 12, color: '#F57C00', marginBottom: 5, fontStyle: 'italic' },
    fakeSelect: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', padding: 12, borderRadius: 6, borderWidth: 1, borderColor: '#ddd' },
    selectBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 15, backgroundColor: '#f9f9f9' },
    modalContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '60%' },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    modalItem: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderColor: '#eee', gap: 10 },
    modalItemText: { fontSize: 16 },
    modalClose: { marginTop: 10, padding: 15, alignItems: 'center' },
    inputGroup: { marginBottom: 15 } // Adicionei para garantir que o estilo exista
});