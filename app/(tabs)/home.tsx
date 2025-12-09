import { useState, useCallback, useEffect } from 'react';
import {
    FlatList, View, Text, StyleSheet, StatusBar, Modal,
    TouchableOpacity, Alert, TouchableWithoutFeedback, TextInput, Linking, ActivityIndicator, Keyboard
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const ITENS_POR_PAGINA = 20;

export default function Home() {
    const db = useSQLiteContext();
    const router = useRouter();

    // Estados de Dados
    const [passageiros, setPassageiros] = useState<any[]>([]);

    // Estados de Controle de Busca e Paginação
    const [textoBusca, setTextoBusca] = useState('');
    const [offset, setOffset] = useState(0); // Onde começa a busca no banco
    const [carregando, setCarregando] = useState(false); // Loading do footer
    const [temMais, setTemMais] = useState(true); // Se ainda tem dados pra buscar

    // Estados do Modal
    const [modalVisible, setModalVisible] = useState(false);
    const [passageiroSelecionado, setPassageiroSelecionado] = useState<any>(null);

    // --- FUNÇÃO PODEROSA DE BUSCA NO BANCO ---
    async function buscarPassageiros(resetar = false) {
        if (carregando) return; // Evita chamadas duplicadas
        if (!resetar && !temMais) return; // Se acabou, não busca mais

        setCarregando(true);

        try {
            const novoOffset = resetar ? 0 : offset;
            const termo = `%${textoBusca.trim()}%`; // O % serve para buscar "qualquer coisa que contenha"

            // SQL Otimizado: Busca em Nome, Bairro, Rua, Telefone ou Nome do Ponto
            const query = `
                SELECT p.*, pt.nome AS nome_ponto, pt.cidade AS cidade_ponto 
                FROM passageiros p
                LEFT JOIN pontos pt ON p.ponto_id = pt.id
                WHERE (
                    p.nome LIKE ? OR 
                    p.bairro LIKE ? OR 
                    p.logradouro LIKE ? OR 
                    p.telefone LIKE ? OR
                    pt.nome LIKE ?
                )
                ORDER BY p.nome
                LIMIT ? OFFSET ?
            `;

            const resultados: any = await db.getAllAsync(query, [
                termo, termo, termo, termo, termo, // Um parametro para cada ? no WHERE
                ITENS_POR_PAGINA,
                novoOffset
            ]);

            if (resetar) {
                setPassageiros(resultados);
            } else {
                // Junta o que já tinha com os novos
                setPassageiros(antigos => [...antigos, ...resultados]);
            }

            // Se vieram menos itens que o limite, significa que acabou o banco
            setTemMais(resultados.length === ITENS_POR_PAGINA);
            setOffset(novoOffset + ITENS_POR_PAGINA);

        } catch (error) {
            console.log('Erro ao buscar:', error);
        } finally {
            setCarregando(false);
        }
    }

    // 1. Recarrega tudo quando a tela ganha foco (atualiza edições)
    useFocusEffect(
        useCallback(() => {
            buscarPassageiros(true);
        }, []) // array vazio para rodar apenas ao focar
    );

    // 2. Quando o usuário digita (Debounce simples: espera ele parar de digitar ou apertar enter)
    // Aqui optei por disparar quando clica na lupa ou submete, mas podemos usar useEffect se quiser busca em tempo real
    useEffect(() => {
        // Reseta a lista e busca do zero quando muda o texto
        const timer = setTimeout(() => {
            buscarPassageiros(true);
        }, 500); // Espera 500ms após parar de digitar para não travar o app

        return () => clearTimeout(timer);
    }, [textoBusca]);

    // --- AÇÕES DO USUÁRIO ---

    function handleAbrirOpcoes(item) {
        setPassageiroSelecionado(item);
        setModalVisible(true);
    }

    function handleEditar() {
        setModalVisible(false);
        router.push({
            pathname: '/(tabs)/form-passageiro',
            params: { id: passageiroSelecionado.id }
        });
    }

    function handleExcluir() {
        Alert.alert(
            'Excluir',
            `Deseja remover ${passageiroSelecionado?.nome}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        await db.runAsync('DELETE FROM passageiros WHERE id = ?', [passageiroSelecionado.id]);
                        setModalVisible(false);
                        buscarPassageiros(true); // Recarrega a lista
                    }
                }
            ]
        );
    }

    function abrirWhatsapp() {
        if (!passageiroSelecionado?.telefone) return Alert.alert('Ops', 'Telefone não cadastrado.');
        let num = passageiroSelecionado.telefone.replace(/\D/g, '');
        if (num.length <= 11) num = '55' + num;
        Linking.openURL(`https://wa.me/${num}`);
    }

    function fazerLigacao() {
        if (!passageiroSelecionado?.telefone) return Alert.alert('Ops', 'Telefone não cadastrado.');
        Linking.openURL(`tel:${passageiroSelecionado.telefone}`);
    }

    // Componente de Loading no final da lista
    const renderFooter = () => {
        if (!carregando) return null;
        return (
            <View style={{ padding: 20 }}>
                <ActivityIndicator size="small" color="#007AFF" />
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />

            <View style={styles.header}>
                <Text style={styles.titulo}>Meus Passageiros</Text>
                {/* Mostra total carregado vs total real seria outra query, por enquanto mostra quantos carregou na tela */}
                <Text style={styles.subtitulo}>Listando {passageiros.length} registros</Text>

                <View style={styles.searchBox}>
                    <Ionicons name="search" size={20} color="#999" style={{ marginRight: 10 }} />
                    <TextInput
                        placeholder="Nome, rua, bairro, ponto ou telefone..."
                        style={styles.searchInput}
                        value={textoBusca}
                        onChangeText={setTextoBusca}
                        placeholderTextColor="#999"
                        returnKeyType="search"
                    />
                    {textoBusca.length > 0 && (
                        <TouchableOpacity onPress={() => setTextoBusca('')}>
                            <Ionicons name="close-circle" size={20} color="#ccc" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={passageiros}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.listaContainer}

                // --- A MÁGICA DA ROLAGEM INFINITA ---
                onEndReached={() => buscarPassageiros(false)} // Busca mais quando chega no fim
                onEndReachedThreshold={0.3} // Começa a buscar quando faltar 30% da tela pra acabar
                ListFooterComponent={renderFooter} // Mostra o loading lá embaixo

                ListEmptyComponent={() => (
                    <View style={styles.vazioContainer}>
                        <Ionicons name={textoBusca ? "search-outline" : "people-outline"} size={60} color="#ccc" />
                        <Text style={styles.vazioTexto}>
                            {carregando ? 'Buscando...' : 'Nenhum passageiro encontrado.'}
                        </Text>
                    </View>
                )}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => handleAbrirOpcoes(item)}
                        activeOpacity={0.7}
                    >
                        <View style={{flex: 1}}>
                            <Text style={styles.nome}>{item.nome}</Text>
                            <Text style={styles.infoLocal}>
                                {item.cidade ? `${item.cidade} - ${item.bairro || ''}` : 'Endereço incompleto'}
                            </Text>
                            <Text style={styles.infoRua} numberOfLines={1}>
                                {item.logradouro}, {item.numero}
                            </Text>
                            <View style={styles.tagPonto}>
                                <Ionicons name="bus-outline" size={14} color="#007AFF" style={{marginRight: 4}} />
                                <Text style={styles.infoPonto} numberOfLines={1}>
                                    {item.nome_ponto || 'Sem ponto'}
                                </Text>
                            </View>
                        </View>
                        <Ionicons name="ellipsis-vertical" size={20} color="#ccc" />
                    </TouchableOpacity>
                )}
            />

            {/* MODAL (MANDEI IGUAL AO ANTERIOR MAS MANTENHA O CÓDIGO) */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <View style={styles.avatarPlaceholder}>
                                        <Text style={styles.avatarText}>
                                            {passageiroSelecionado?.nome?.charAt(0).toUpperCase()}
                                        </Text>
                                    </View>
                                    <View>
                                        <Text style={styles.modalTitle}>{passageiroSelecionado?.nome}</Text>
                                        <Text style={styles.modalSubtitle}>ID: {passageiroSelecionado?.id}</Text>
                                    </View>
                                </View>

                                <View style={styles.contactRow}>
                                    <TouchableOpacity style={[styles.contactBtn, {backgroundColor: '#25D366'}]} onPress={abrirWhatsapp}>
                                        <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                                        <Text style={styles.contactText}>WhatsApp</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity style={[styles.contactBtn, {backgroundColor: '#455A64'}]} onPress={fazerLigacao}>
                                        <Ionicons name="call" size={20} color="#fff" />
                                        <Text style={styles.contactText}>Ligar</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.addressBox}>
                                    <View style={styles.addressHeader}>
                                        <Ionicons name="location-sharp" size={16} color="#666" />
                                        <Text style={styles.addressTitle}>Endereço Residencial</Text>
                                    </View>
                                    <Text style={styles.addressText}>
                                        {passageiroSelecionado?.logradouro ? `${passageiroSelecionado.logradouro}, ${passageiroSelecionado.numero}` : 'Rua não informada'}
                                    </Text>
                                    <Text style={styles.addressSubText}>
                                        {passageiroSelecionado?.bairro} - {passageiroSelecionado?.cidade}
                                    </Text>
                                </View>

                                <View style={styles.divider} />

                                <TouchableOpacity style={styles.btnModalEditar} onPress={handleEditar}>
                                    <Ionicons name="pencil" size={20} color="#007AFF" style={{ marginRight: 10 }} />
                                    <Text style={[styles.txtBtnModal, {color: '#007AFF'}]}>Editar Dados</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.btnModalExcluir} onPress={handleExcluir}>
                                    <Ionicons name="trash" size={20} color="#FF5252" style={{ marginRight: 10 }} />
                                    <Text style={[styles.txtBtnModal, {color: '#FF5252'}]}>Excluir Passageiro</Text>
                                </TouchableOpacity>

                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { padding: 20, paddingTop: 50, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    titulo: { fontSize: 28, fontWeight: 'bold', color: '#333' },
    subtitulo: { fontSize: 14, color: '#666', marginTop: 5, marginBottom: 15 },

    searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 10 },
    searchInput: { flex: 1, fontSize: 16, color: '#333' },

    listaContainer: { paddingBottom: 100 },
    card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    nome: { fontSize: 18, fontWeight: '600', color: '#333' },
    infoLocal: { fontSize: 14, color: '#666', marginTop: 2 },
    infoRua: { fontSize: 13, color: '#999', marginTop: 1 }, // Estilo novo pra rua na lista

    tagPonto: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E3F2FD', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginTop: 8 },
    infoPonto: { fontSize: 12, color: '#007AFF', fontWeight: '600' },

    vazioContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
    vazioTexto: { fontSize: 18, fontWeight: 'bold', color: '#555', marginTop: 20 },

    // MODAL
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: 'white', borderRadius: 24, padding: 20, width: '100%', maxWidth: 340, elevation: 5 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#E3F2FD', alignItems: 'center', justifyContent: 'center', marginRight: 15 },
    avatarText: { fontSize: 20, fontWeight: 'bold', color: '#007AFF' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    modalSubtitle: { fontSize: 14, color: '#888' },
    contactRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    contactBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 8, gap: 8 },
    contactText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
    addressBox: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#eee' },
    addressHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 5 },
    addressTitle: { fontSize: 12, fontWeight: 'bold', color: '#666', textTransform: 'uppercase' },
    addressText: { fontSize: 16, color: '#333', fontWeight: '500' },
    addressSubText: { fontSize: 14, color: '#666' },
    divider: { height: 1, backgroundColor: '#eee', marginBottom: 15 },
    btnModalEditar: { flexDirection: 'row', backgroundColor: '#E3F2FD', width: '100%', padding: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    btnModalExcluir: { flexDirection: 'row', backgroundColor: '#FFEBEE', width: '100%', padding: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    txtBtnModal: { fontSize: 16, fontWeight: 'bold' },
});