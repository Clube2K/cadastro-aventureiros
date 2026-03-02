import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, push, onValue, remove, update, get } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFBkQ-I_2dTMvFSRIwMAjh2aJeAZ7vByc",
  authDomain: "clube-lb-sistema.firebaseapp.com",
  databaseURL: "https://clube-lb-sistema-default-rtdb.firebaseio.com",
  projectId: "clube-lb-sistema",
  storageBucket: "clube-lb-sistema.firebasestorage.app",
  messagingSenderId: "591603437044",
  appId: "1:591603437044:web:7c9dffbbe119fb87defda1"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// === FUNÇÕES GLOBAIS ===

// Função auxiliar para formatar telefone
function formatarTelefone(telefone) {
    if (!telefone) return "";
    
    // 1. Remove tudo o que não é número
    let v = telefone.replace(/\D/g, "");
    
    // 2. Limita a 11 números (42 + 9 + 8888 + 8888)
    v = v.substring(0, 11);
    
    // 3. Aplica a formatação (42) 99999-9999
    v = v.replace(/^(\d{2})(\d)/g, "($1) $2"); // Coloca parênteses em volta dos dois primeiros dígitos
    v = v.replace(/(\d)(\d{4})$/, "$1-$2");    // Coloca o hífen antes dos últimos 4 dígitos
    
    return v;
}

window.toggleRow = (element) => { 
    if (window.innerWidth <= 768) {
        element.classList.toggle('aberto'); 
    }
};

window.excluirCrianca = (id) => {
    if(confirm("Tem certeza que deseja excluir esta criança?")) {
        remove(ref(db, 'inscricoes/' + id))
            .then(() => alert("Excluído com sucesso!"))
            .catch((erro) => alert("Erro ao excluir: " + erro.message));
    }
};

window.prepararEdicao = (id, nome, idade, resp, contato, end) => {
    document.getElementById('idCriança').value = id;
    document.getElementById('nome').value = nome;
    document.getElementById('idade').value = idade;
    document.getElementById('responsavel').value = resp;
    document.getElementById('contato').value = contato;
    document.getElementById('endereco').value = end;

    tituloModal.innerText = "Editar Criança";
    modal.style.display = 'flex';
};

// === LÓGICA DO SISTEMA ===

const telaLogin = document.getElementById('tela-login');
const sistemaPrincipal = document.getElementById('sistema-principal');
const formLogin = document.getElementById('formLogin');
const msgErroLogin = document.getElementById('msgErroLogin');
const modal = document.getElementById('modal');
const formCadastro = document.getElementById('formCadastro');
const tituloModal = document.getElementById('tituloModal');
const tabelaCorpo = document.getElementById('tabela-corpo');

onAuthStateChanged(auth, (user) => {
    if (user) {
        telaLogin.style.display = 'none';
        sistemaPrincipal.style.display = 'block';
        carregarTabela();
    } else {
        telaLogin.style.display = 'flex';
        sistemaPrincipal.style.display = 'none';
    }
});

formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('emailLogin').value;
    const senha = document.getElementById('senhaLogin').value;
    signInWithEmailAndPassword(auth, email, senha).catch(() => {
        msgErroLogin.innerText = "E-mail ou senha incorretos.";
    });
});

document.getElementById('btnSair').addEventListener('click', () => signOut(auth));

document.getElementById('btnNovo').onclick = () => {
    formCadastro.reset();
    document.getElementById('idCriança').value = "";
    tituloModal.innerText = "Cadastrar Criança";
    modal.style.display = 'flex';
};

document.getElementById('btnCancelar').onclick = () => modal.style.display = 'none';

document.getElementById('contato').addEventListener('input', function (e) {
    e.target.value = formatarTelefone(e.target.value);
});

formCadastro.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('idCriança').value;
    const dados = {
        nome: document.getElementById('nome').value,
        idade: document.getElementById('idade').value,
        responsavel: document.getElementById('responsavel').value,
        contato: document.getElementById('contato').value,
        endereco: document.getElementById('endereco').value
    };

    if (id) {
        update(ref(db, 'inscricoes/' + id), dados).then(() => modal.style.display = 'none');
    } else {
        push(ref(db, 'inscricoes'), dados).then(() => modal.style.display = 'none');
    }
});

function carregarTabela() {
    const campoBusca = document.getElementById('campoBusca');
    
    onValue(ref(db, 'inscricoes'), (snapshot) => {
        const dadosOriginais = snapshot.val();
        
        // Função interna para renderizar
        const renderizar = (dados) => {
            tabelaCorpo.innerHTML = "";
            if(document.getElementById('loading')) document.getElementById('loading').style.display = 'none';

            if (dados) {
                Object.entries(dados).forEach(([id, item]) => {
                    tabelaCorpo.innerHTML += `
                        <tr onclick="toggleRow(this)" class="linha-clicavel">
                            <td data-label="Nome">
                                <strong>${item.nome}</strong>
                                <i class="fas fa-chevron-down seta-expandir"></i>
                            </td>
                            <td data-label="Idade">${item.idade}</td>
                            <td data-label="Responsável">${item.responsavel}</td>
                            <td data-label="Contato">${item.contato}</td>
                            <td data-label="Endereço">${item.endereco}</td>
                            <td data-label="Ações">
                                <button class="btn-acao btn-editar" onclick="event.stopPropagation(); prepararEdicao('${id}', '${item.nome}', '${item.idade}', '${item.responsavel}', '${item.contato}', '${item.endereco}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn-acao btn-excluir" onclick="event.stopPropagation(); excluirCrianca('${id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `;
                });
            } else {
                tabelaCorpo.innerHTML = "<tr><td colspan='6' style='text-align:center'>Nenhum cadastro encontrado.</td></tr>";
            }
        };

        // Renderiza tudo inicialmente
        renderizar(dadosOriginais);

        // Lógica da Busca
        campoBusca.oninput = () => {
            const termo = campoBusca.value.toLowerCase();
            const filtrados = {};
            
            if (dadosOriginais) {
                Object.entries(dadosOriginais).forEach(([id, item]) => {
                    if (item.nome.toLowerCase().includes(termo)) {
                        filtrados[id] = item;
                    }
                });
                renderizar(filtrados);
            }
        };
    });
}

// === EXPORTAR PDF ===
document.getElementById('btnPDF').onclick = () => {
    const dbRef = ref(db, 'inscricoes');

    get(dbRef).then((snapshot) => {
        const dados = snapshot.val();
        if (!dados) { alert("Sem dados!"); return; }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // 1. CARREGAR IMAGENS
        // Pega as imagens invisíveis do HTML
        const logo2k = document.getElementById('logoClube').src; 
        const logoTriangulo = document.getElementById('logo-triangulo').src; // Corrigido o erro de digitação "documet"

        // 2. DESENHAR OS LOGOS
        try {
            // Logo 2K na Esquerda (X=14)
            // IMPORTANTE: Mudei para 'JPEG' pois suas imagens no HTML são .jpeg
            doc.addImage(logo2k, 'JPEG', 14, 10, 25, 25);
            
            // Logo Triângulo na Direita (X=176)
            doc.addImage(logoTriangulo, 'JPEG', 176, 10, 20, 20);
        } catch (e) {
            console.error("Erro nos logos:", e);
        }

        // 3. TÍTULO CENTRALIZADO
        doc.setFontSize(18);
        doc.setTextColor(44, 62, 80);
        doc.text("Clube de Aventureiros", 105, 20, { align: "center" });
        
        doc.setFontSize(14);
        doc.setTextColor(211, 84, 0); 
        doc.text("Relatório Oficial de Inscritos", 105, 28, { align: "center" });

        // 4. DATA E LINHA
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text(`Emitido em: ${new Date().toLocaleString()}`, 14, 42);
        doc.line(14, 45, 196, 45);

        // 5. TABELA
        const linhas = [];
        Object.values(dados).forEach(item => {
            linhas.push([item.nome, item.idade, item.responsavel, item.contato, item.endereco]);
        });

        doc.autoTable({
            startY: 50,
            head: [['Nome', 'Idade', 'Responsável', 'Contato', 'Endereço']],
            body: linhas,
            theme: 'grid',
            headStyles: { fillColor: [211, 84, 0], textColor: [255, 255, 255], halign: 'center' },
            styles: { fontSize: 8, cellPadding: 3 },
            alternateRowStyles: { fillColor: [245, 245, 245] }
        });

        // 6. RODAPÉ
        const totalPaginas = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPaginas; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${totalPaginas}`, 196, 285, { align: 'right' });
        }

        doc.save(`relatorio_clube_2k_${new Date().toLocaleDateString()}.pdf`);
    });
};