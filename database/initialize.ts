import { type SQLiteDatabase } from 'expo-sqlite';

export async function initializeDatabase(db: SQLiteDatabase) {
    try {
        // Tabela de Pontos (Agora com Cidade para filtrar)
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS pontos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        cidade TEXT NOT NULL,
        referencia TEXT
      );
    `);

        // Tabela de Passageiros (Atualizada com endereço completo)
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS passageiros (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefone TEXT,
        cep TEXT,
        logradouro TEXT,
        numero TEXT,
        complemento TEXT,
        bairro TEXT,
        cidade TEXT,
        estado TEXT,
        ponto_id INTEGER, -- Chave estrangeira (Ligação com a tabela pontos)
        data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ponto_id) REFERENCES pontos (id)
      );
    `);

        console.log('Banco de dados atualizado!');
    } catch (error) {
        console.error('Erro ao iniciar banco:', error);
    }
}