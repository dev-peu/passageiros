import { useState, useCallback, useEffect } from 'react';
import {
    View, Text, FlatList, StyleSheet, TouchableOpacity,
    StatusBar, Modal, Alert, TouchableWithoutFeedback, TextInput, ActivityIndicator
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

const ITENS_POR_PAGINA = 20;

export default function ListaPontos() {
    const db = useSQLiteContext();
    const router = useRouter();

    // Estados de Dados e Controle
    const [pontos, setPontos] = useState<any[]>([]);
    const [textoBusca, setTextoBusca] = useState('');
    const [offset, setOffset] = useState(0);
    const [carregando, setCarregando] = useState(false);
    const [temMais, setTemMais] = useState(true);

    // Estados do Modal
    const [modalVisible, setModalVisible] = useState(false);
    const [pontoSelecionado, setPontoSelecionado] = useState<any>(null);

    // --- LÓGICA DE BUSCA E PAGINAÇÃO ---
    async function carregarPontos(resetar = false) {
        if (carregando) return;
        if (!resetar && !temMais) return;

        setCarregando(true);
        try {
            const novoOffset = resetar ? 0 : offset;
            const termo = `%${textoBusca.trim()}%`;

            // SQL: Busca em nome, cidade ou referencia
            const query = `
                SELECT * FROM pontos 
                WHERE (nome LIKE ? OR cidade LIKE ? OR referencia LIKE ?)
                ORDER BY nome
                LIMIT ? OFFSET ?
            `;

            const result: any = await db.getAllAsync(query, [
                termo, termo, termo,
                ITENS_POR_PAGINA,
                novoOffset
            ]);

            if (resetar) {
                setPontos(result);
            } else {
                setPontos(antigos => [...antigos, ...result]);
            }

            setTemMais(result.length === ITENS_POR_PAGINA);
            setOffset(novoOffset + ITENS_POR_PAGINA);
        } catch (e) {
            console.log(e);
        } finally {
            setCarregando(false);
        }
    }

    // 1. Recarrega ao entrar na tela (atualiza edições)
    useFocusEffect(
        useCallback(() => {
            carregarPontos(true);
        }, [])
    );

    // 2. Busca automática quando digita (com atraso de 500ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            carregarPontos(true);
        }, 500);
        return () => clearTimeout(timer);
    }, [textoBusca]);

    // --- AÇÕES ---
    function handleAbrirOpcoes(item) {
        setPontoSelecionado(item);
        setModalVisible(true);
    }

    function handleEditar() {
        setModalVisible(false);
        router.push({
            pathname: '/(tabs)/form-parada',
            params: { id: pontoSelecionado.id }
        });
    }

    function handleExcluir() {
        Alert.alert(
            'Excluir Ponto',
            `Tem certeza que deseja apagar "${pontoSelecionado?.nome}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            // VERIFICAÇÃO DE SEGURANÇA: Tem passageiro usando esse ponto?
                            const qtd: any = await db.getFirstAsync(
                                'SELECT count(*) as total FROM passageiros WHERE ponto_id = ?',
                                [pontoSelecionado.id]
                            );

                            if (qtd.total > 0) {
                                Alert.alert('Negado', `Existem ${qtd.total} passageiros usando este ponto. Mude o ponto deles antes de excluir.`);
                                return;
                            }

                            await db.runAsync('DELETE FROM pontos WHERE id = ?', [pontoSelecionado.id]);
                            setModalVisible(false);
                            carregarPontos(true); // Recarrega a lista do zero
                        } catch (e) {
                            Alert.alert('Erro', 'Não foi possível excluir.');
                        }
                    }
                }
            ]
        );
    }

    const renderFooter = () => {
        if (!carregando) return null;
        return <View style={{ padding: 20 }}><ActivityIndicator size="small" color="#FF9800" /></View>;
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />

            <View style={styles.header}>
                <Text style={styles.titulo}>Pontos de Parada</Text>
                <Text style={styles.subtitulo}>{pontos.length} listados na tela</Text>

                {/* --- BARRA DE PESQUISA --- */}
                <View style={styles.searchBox}>
                    <Ionicons name="search" size={20} color="#999" style={{ marginRight: 10 }} />
                    <TextInput
                        placeholder="Nome, cidade ou referência..."
                        style={styles.searchInput}
                        value={textoBusca}
                        onChangeText={setTextoBusca}
                        placeholderTextColor="#999"
                    />
                    {textoBusca.length > 0 && (
                        <TouchableOpacity onPress={() => setTextoBusca('')}>
                            <Ionicons name="close-circle" size={20} color="#ccc" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={pontos}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={{ paddingBottom: 100 }}
                onEndReached={() => carregarPontos(false)}
                onEndReachedThreshold={0.3}
                ListFooterComponent={renderFooter}
                ListEmptyComponent={() => (
                    <View style={styles.empty}>
                        <Ionicons name="map-outline" size={50} color="#ccc" style={{marginBottom: 10}} />
                        <Text style={styles.emptyText}>
                            {carregando ? 'Buscando...' : 'Nenhum ponto encontrado.'}
                        </Text>
                    </View>
                )}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => handleAbrirOpcoes(item)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.iconContainer}>
                            <Ionicons name="location" size={24} color="#FF9800" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.nome}>{item.nome}</Text>
                            <Text style={styles.cidade}>{item.cidade}</Text>
                            {item.referencia ? <Text style={styles.ref} numberOfLines={1}>{item.referencia}</Text> : null}
                        </View>
                        <Ionicons name="ellipsis-vertical" size={20} color="#ccc" />
                    </TouchableOpacity>
                )}
            />

            {/* FAB (Botão Flutuante) */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/(tabs)/form-parada')}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>

            {/* --- MODAL DE OPÇÕES --- */}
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
                                    <View style={[styles.iconContainer, {backgroundColor: '#FFF3E0', marginRight: 0, marginBottom: 10}]}>
                                        <Ionicons name="location" size={30} color="#FF9800" />
                                    </View>
                                    <Text style={styles.modalTitle}>{pontoSelecionado?.nome}</Text>
                                    <Text style={styles.modalSubtitle}>{pontoSelecionado?.cidade}</Text>
                                </View>

                                <TouchableOpacity style={styles.btnModalEditar} onPress={handleEditar}>
                                    <Ionicons name="pencil" size={20} color="#FF9800" style={{marginRight: 10}}/>
                                    <Text style={[styles.txtBtnModal, {color: '#FF9800'}]}>Editar Ponto</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.btnModalExcluir} onPress={handleExcluir}>
                                    <Ionicons name="trash" size={20} color="#FF5252" style={{marginRight: 10}}/>
                                    <Text style={[styles.txtBtnModal, {color: '#FF5252'}]}>Excluir Ponto</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.btnModalCancelar} onPress={() => setModalVisible(false)}>
                                    <Text style={[styles.txtBtnModal, {color: '#999', fontSize: 14}]}>Cancelar</Text>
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
    header: { padding: 20, paddingTop: 50, borderBottomWidth: 1, borderColor: '#f0f0f0', backgroundColor: '#fff' },
    titulo: { fontSize: 28, fontWeight: 'bold', color: '#333' },
    subtitulo: { color: '#666', marginBottom: 15 },

    // Estilo da Busca
    searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 10 },
    searchInput: { flex: 1, fontSize: 16, color: '#333' },

    card: { flexDirection: 'row', padding: 20, borderBottomWidth: 1, borderColor: '#f0f0f0', alignItems: 'center' },
    iconContainer: { width: 45, height: 45, backgroundColor: '#FFF3E0', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
    nome: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    cidade: { fontSize: 14, color: '#FF9800', fontWeight: '600' },
    ref: { fontSize: 13, color: '#888', fontStyle: 'italic', marginTop: 2 },

    empty: { padding: 40, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: '#999', fontSize: 16 },

    fab: { position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: '#FF9800', alignItems: 'center', justifyContent: 'center', elevation: 6 },

    // --- MODAL ---
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: 'white', borderRadius: 24, padding: 20, width: '100%', maxWidth: 320, alignItems: 'center', elevation: 5 },
    modalHeader: { alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', textAlign: 'center' },
    modalSubtitle: { fontSize: 14, color: '#666', marginBottom: 5 },

    btnModalEditar: { flexDirection: 'row', backgroundColor: '#FFF3E0', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    btnModalExcluir: { flexDirection: 'row', backgroundColor: '#FFEBEE', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    btnModalCancelar: { padding: 10 },
    txtBtnModal: { fontSize: 16, fontWeight: 'bold' }
});