// server.js
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const TOKEN = "c4e93e161ac7beeac6efb8cfecfab38750f3c0e8f96d2df493ef81ad55340ef5"; // SEU TOKEN
const API_BASE = "https://api.olhovivo.sptrans.com.br/v2.1";

// ----------------------------------------------------
// 1. SERVIR O FRONTEND (index.html)
// ----------------------------------------------------
app.use(express.static(path.join(__dirname, '/')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ----------------------------------------------------
// 2. ROTA DE PROXY PARA BUSCA DE LINHAS
// ----------------------------------------------------
app.get('/api/buscar', async (req, res) => {
    const termosBusca = req.query.termosBusca;

    if (!termosBusca) {
        return res.status(400).json({ error: "O parâmetro 'termosBusca' é obrigatório." });
    }

    let apiCredentials = null;

    // =======================================================
    // PASSO A: AUTENTICAÇÃO (POST)
    // =======================================================
    try {
        const urlAuth = `${API_BASE}/Login/Autenticar?token=${TOKEN}`;
        
        const authResponse = await fetch(urlAuth, { method: 'POST' });

        const authBody = await authResponse.text();
        if (authBody.trim() !== 'true') {
            return res.status(401).json({ error: "Autenticação SPTrans falhou. Verifique o token." });
        }

        // Extrai o cookie de sessão
        const setCookieHeader = authResponse.headers.get('set-cookie');
        if (setCookieHeader) {
            const match = setCookieHeader.match(/apiCredentials=([^;]+)/i);
            if (match && match[1]) {
                apiCredentials = `apiCredentials=${match[1]}`;
            }
        }

        if (!apiCredentials) {
            return res.status(500).json({ error: "Cookie de sessão 'apiCredentials' não foi encontrado." });
        }

    } catch (error) {
        console.error("Erro na autenticação:", error);
        return res.status(500).json({ error: `Erro de conexão com a SPTrans na autenticação: ${error.message}` });
    }

    // =======================================================
    // PASSO B: CONSULTA (GET) USANDO O COOKIE
    // =======================================================
    try {
        const urlBusca = `${API_BASE}/Linha/Buscar?termosBusca=${encodeURIComponent(termosBusca)}`;

        const searchResponse = await fetch(urlBusca, {
            method: 'GET',
            headers: {
                'Cookie': apiCredentials // CRUCIAL: Envia o cookie
            }
        });
        
        const linhas = await searchResponse.json();

        // Retorna o JSON da SPTrans
        return res.status(searchResponse.status).json(linhas);

    } catch (error) {
        console.error("Erro na consulta:", error);
        return res.status(500).json({ error: `Erro na consulta de linhas: ${error.message}` });
    }
});

// ----------------------------------------------------
// 3. INICIALIZAÇÃO DO SERVIDOR
// ----------------------------------------------------
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
