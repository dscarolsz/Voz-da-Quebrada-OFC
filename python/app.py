import os
import sqlite3
from datetime import datetime
from flask import Flask, request, jsonify, g, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='../', static_url_path='')
CORS(app, supports_credentials=True)

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voz_da_quebrada.db')

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DB_PATH)
        db.row_factory = sqlite3.Row
    return db

@app.teardown_appcontext
def close_db(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    with app.app_context():
        db = get_db()
        db.executescript('''
            CREATE TABLE IF NOT EXISTS usuarios (
                id TEXT PRIMARY KEY,
                nome TEXT NOT NULL,
                bairro TEXT,
                email TEXT UNIQUE NOT NULL,
                senha TEXT NOT NULL,
                criado_em TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS sessoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id TEXT NOT NULL,
                token TEXT UNIQUE NOT NULL,
                criado_em TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
            );
            CREATE TABLE IF NOT EXISTS ocorrencias (
                id TEXT PRIMARY KEY,
                titulo TEXT NOT NULL,
                categoria TEXT NOT NULL,
                local TEXT NOT NULL,
                descricao TEXT NOT NULL,
                imagem TEXT DEFAULT '',
                anonimo INTEGER DEFAULT 0,
                codigo TEXT,
                codigo_exclusao TEXT,
                situacao TEXT DEFAULT 'Aberta',
                usuario_id TEXT,
                autor_email TEXT,
                autor TEXT,
                conta_verificada INTEGER DEFAULT 0,
                data_criacao TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
            );
            CREATE TABLE IF NOT EXISTS atualizacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ocorrencia_id TEXT NOT NULL,
                autor TEXT NOT NULL,
                texto TEXT NOT NULL,
                situacao TEXT,
                data TEXT NOT NULL,
                FOREIGN KEY (ocorrencia_id) REFERENCES ocorrencias(id)
            );
            CREATE TABLE IF NOT EXISTS comentarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ocorrencia_id TEXT NOT NULL,
                autor TEXT NOT NULL,
                texto TEXT NOT NULL,
                data TEXT NOT NULL,
                FOREIGN KEY (ocorrencia_id) REFERENCES ocorrencias(id)
            );
            CREATE TABLE IF NOT EXISTS patrocinadores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                nivel TEXT NOT NULL,
                descricao TEXT NOT NULL,
                foto TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS comercios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                categoria TEXT NOT NULL,
                descricao TEXT NOT NULL,
                selo TEXT,
                foto TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS eventos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                titulo TEXT NOT NULL,
                dia TEXT NOT NULL,
                local TEXT NOT NULL,
                tipo TEXT NOT NULL,
                foto TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS equipe (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                papel TEXT NOT NULL,
                bio TEXT,
                tecnica TEXT,
                foto TEXT DEFAULT '',
                instagram TEXT DEFAULT '',
                linkedin TEXT DEFAULT ''
            );
        ''')
        db.commit()
        if db.execute('SELECT COUNT(*) FROM patrocinadores').fetchone()[0] == 0:
            db.executemany(
                'INSERT INTO patrocinadores (nome, nivel, descricao, foto) VALUES (?, ?, ?, ?)',
                [
                    ('Rede Popular de Materiais', 'Patrocinador Ouro', 'Ajuda a manter a rede comunitária no ar e apoia ações de melhoria nas ruas.', '../img/patrocinador-rede-popular.png'),
                    ('Farmácia Bem Estar', 'Patrocinador Prata', 'Apoia iniciativas de acessibilidade e cuidado com os moradores e idosos do bairro.', '../img/patrocinador-farmacia-bem-estar.png'),
                    ('Kaique Aleixo', 'Patrocinador', 'Patrocinador e ajuda com investimento no Voz da Quebrada.', '../img/foto-kaique-aleixo.png')
                ]
            )
        if db.execute('SELECT COUNT(*) FROM comercios').fetchone()[0] == 0:
            db.executemany(
                'INSERT INTO comercios (nome, categoria, descricao, selo, foto) VALUES (?, ?, ?, ?, ?)',
                [
                    ('Padaria do Seu Tonho', 'Panificação & Café', 'Pão quente às 6h, café coado na hora e desconto para idosos toda terça.', 'Apoia o Voz do Bairro', '../img/padaria-do-seu-tonho.png'),
                    ('Mercearia & Hortifrúti da Praça', 'Alimentos Frescos', 'Verduras frescas, entregas a pé na vizinhança e apoio direto aos projetos da comunidade.', 'Parceiro Local', '../img/mercearia-e-hortifruti.png'),
                    ('Oficina & Bicicletaria do Beto', 'Mobilidade', 'Manutenção de bikes, calibragem gratuita e peças acessíveis para quem se move pelo bairro.', 'Comércio Parceiro', '../img/oficina-do-beto.png')
                ]
            )
        if db.execute('SELECT COUNT(*) FROM eventos').fetchone()[0] == 0:
            db.executemany(
                'INSERT INTO eventos (titulo, dia, local, tipo, foto) VALUES (?, ?, ?, ?, ?)',
                [
                    ('Samba da Praça', 'Sábado · 16h', 'Praça Central', 'Samba', '../img/samba_da_praca.png'),
                    ('Samba da Vó', 'Domingo · 14h', 'Largo da Matriz', 'Samba', '../img/samba_da_vo.png'),
                    ('Pagode da Vila Nova', 'Sábado · 17h30', 'Rua Sete, 300', 'Samba', '../img/pagode_vila_nova.png'),
                    ('Samba de Mesa do Mercado', 'Domingo · 12h', 'Mercado Comunitário', 'Samba', '../img/samba_mesa_mercado.png')
                ]
            )
        if db.execute('SELECT COUNT(*) FROM equipe').fetchone()[0] == 0:
            db.executemany(
                'INSERT INTO equipe (nome, papel, bio, tecnica, foto, instagram, linkedin) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [
                    ('Ana Carolina', 'Full-Stack, Mural, Dados & Acessibilidade', 'Desenvolve e mantém as telas e os dados do portal, organiza o fluxo do mural de ocorrências e cuida da acessibilidade para que qualquer morador consiga usar.', 'Arquitetura full-stack do portal, integrando telas interativas, persistência/organização de dados e recursos de acessibilidade ponta a ponta.', '../img/ana-carolina.jpg', 'https://instagram.com/carol.sz____', 'https://www.linkedin.com/in/ana-carolina-ods/'),
                    ('Júlia Martins', 'Designer, Coordenação & Escuta Comunitária', 'Acompanha ocorrências do mural, organiza mutirões e garante que o registro do morador vire cobrança real.', 'Definição de identidade visual, hierarquia tipográfica, paleta de cores e layout responsivo de telas e cartões do portal.', '../img/foto-julia.jpeg', 'https://instagram.com/mar.juu', 'https://www.linkedin.com/in/julia-barbosa-5b3372211/'),
                    ('Isabelly Silva', 'Designer, Comunicação, Mural & Mobilização', 'Ajuda a divulgar os avisos do bairro, organiza o diálogo com os moradores e fortalece a participação comunitária.', 'Desenvolvimento de artes, selos, banners e elementos gráficos alinhados à identidade visual do projeto e da comunidade.', '../img/foto-isabelly.jpeg', '', 'https://www.linkedin.com/in/isabelly-lohanne-745642243'),
                    ('Ryan da Silva', 'Full-Stack, Cultura, Samba & Integração', 'Reúne jovens, famílias e idosos nas rodas de samba de fim de semana e na preservação da história do bairro.', 'Cuida da integração full-stack da agenda cultural, conectando os dados dos eventos de samba às telas exibidas no portal.', '../img/foto-ryan.jpeg', 'https://instagram.com/ryanzin_zs18', 'https://www.linkedin.com/in/ryan-da-silva-brito-565114261/'),
                    ('Marco Aurélio', 'Scrum-Master, Parcerias Locais & Acompanhamento', 'Acompanha o andamento das demandas no mural e ajuda a conectar o projeto com iniciativas e apoios do bairro.', 'Organização dos dados de comércios parceiros e patrocinadores, além do acompanhamento de indicadores e status das demandas.', '../img/foto-marco-aurelio.png', '', 'https://www.linkedin.com/in/marco-aur%C3%A9lio-oliveira-alves-/'),
                    ('Paula Oliveira', 'P.O, Apoio aos Moradores & Cuidado Comunitário', 'Auxilia os moradores no registro claro das ocorrências e cuida da escuta ativa de quem precisa de ajuda no dia a dia.', 'Validação de usabilidade no fluxo de registro de ocorrências, padronização de relatos e acessibilidade no suporte aos usuários.', '../img/foto-paula.jpeg', 'https://www.instagram.com/violtxsy/', 'https://www.linkedin.com/in/paula-oliveira-81873128a/')
                ]
            )
        db.commit()

import uuid
import hashlib

def gerar_token():
    return hashlib.sha256(uuid.uuid4().bytes).hexdigest()

def gerar_codigo():
    import random
    return 'VB-' + str(random.randint(1000, 9999))

def autenticar_por_token():
    token = request.headers.get('Authorization', '')
    if token.startswith('Bearer '):
        token = token[7:]
    if not token:
        return None
    row = get_db().execute('SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token = ?', (token,)).fetchone()
    if row:
        return dict(row)
    return None

@app.route('/api/init', methods=['POST'])
def api_init():
    init_db()
    return jsonify({'status': 'ok'})

@app.route('/api/cadastro', methods=['POST'])
def api_cadastro():
    data = request.get_json(force=True) or {}
    nome = (data.get('nome') or '').strip()
    bairro = (data.get('bairro') or '').strip()
    email = (data.get('email') or '').strip().lower()
    senha = data.get('senha') or ''
    if not nome or not email or not senha:
        return jsonify({'erro': 'Nome, e-mail e senha são obrigatórios'}), 400
    db = get_db()
    if db.execute('SELECT id FROM usuarios WHERE email = ?', (email,)).fetchone():
        return jsonify({'erro': 'Já existe uma conta com este e-mail'}), 409
    uid = 'user-' + str(uuid.uuid4().int)[:12]
    db.execute('INSERT INTO usuarios (id, nome, bairro, email, senha) VALUES (?, ?, ?, ?, ?)',
               (uid, nome, bairro, email, senha))
    db.commit()
    token = gerar_token()
    db.execute('INSERT INTO sessoes (usuario_id, token) VALUES (?, ?)', (uid, token))
    db.commit()
    return jsonify({'token': token, 'usuario': {'id': uid, 'nome': nome, 'bairro': bairro, 'email': email}})

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json(force=True) or {}
    email = (data.get('email') or '').strip().lower()
    senha = data.get('senha') or ''
    if not email or not senha:
        return jsonify({'erro': 'E-mail e senha são obrigatórios'}), 400
    db = get_db()
    user = db.execute('SELECT * FROM usuarios WHERE email = ?', (email,)).fetchone()
    if not user or user['senha'] != senha:
        return jsonify({'erro': 'E-mail ou senha incorretos'}), 401
    db.execute('DELETE FROM sessoes WHERE usuario_id = ?', (user['id'],))
    token = gerar_token()
    db.execute('INSERT INTO sessoes (usuario_id, token) VALUES (?, ?)', (user['id'], token))
    db.commit()
    return jsonify({'token': token, 'usuario': {'id': user['id'], 'nome': user['nome'], 'bairro': user['bairro'], 'email': user['email']}})

@app.route('/api/logout', methods=['POST'])
def api_logout():
    token = request.headers.get('Authorization', '')
    if token.startswith('Bearer '):
        token = token[7:]
    if token:
        get_db().execute('DELETE FROM sessoes WHERE token = ?', (token,))
        get_db().commit()
    return jsonify({'status': 'ok'})

@app.route('/api/usuario', methods=['GET'])
def api_usuario():
    user = autenticar_por_token()
    if not user:
        return jsonify({'erro': 'não autenticado'}), 401
    return jsonify({'usuario': {'id': user['id'], 'nome': user['nome'], 'bairro': user['bairro'], 'email': user['email']}})

@app.route('/api/ocorrencias', methods=['GET'])
def api_listar_ocorrencias():
    db = get_db()
    q = (request.args.get('q') or '').strip().lower()
    cat = request.args.get('categoria') or 'Todas'
    sit = request.args.get('situacao') or 'Todas'
    sql = 'SELECT * FROM ocorrencias WHERE 1=1'
    params = []
    if cat != 'Todas':
        sql += ' AND categoria = ?'
        params.append(cat)
    if sit != 'Todas':
        sql += ' AND situacao = ?'
        params.append(sit)
    if q:
        sql += ' AND (lower(titulo) LIKE ? OR lower(local) LIKE ? OR lower(descricao) LIKE ?)'
        like = '%' + q + '%'
        params.extend([like, like, like])
    sql += ' ORDER BY data_criacao DESC'
    rows = db.execute(sql, params).fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/ocorrencias', methods=['POST'])
def api_criar_ocorrencia():
    data = request.get_json(force=True) or {}
    titulo = (data.get('titulo') or '').strip()
    categoria = (data.get('categoria') or '').strip()
    local = (data.get('local') or '').strip()
    descricao = (data.get('descricao') or '').strip()
    imagem = data.get('imagem') or ''
    anonimo = bool(data.get('anonimo'))
    usuario = autenticar_por_token()
    oid = 'oc-' + str(uuid.uuid4().int)[:12]
    db = get_db()
    codigo = None
    codigo_exclusao = None
    if anonimo:
        codigo = gerar_codigo()
        codigo_exclusao = codigo
    if usuario:
        db.execute(
            '''INSERT INTO ocorrencias (id, titulo, categoria, local, descricao, imagem, anonimo, codigo, codigo_exclusao,
             usuario_id, autor_email, autor, conta_verificada, situacao)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Aberta')''',
            (oid, titulo, categoria, local, descricao, imagem, 0, None, None,
             usuario['id'], usuario['email'], usuario['nome'], 1)
        )
    else:
        if not anonimo:
            return jsonify({'erro': 'Faça login ou marque anônimo'}), 400
        db.execute(
            '''INSERT INTO ocorrencias (id, titulo, categoria, local, descricao, imagem, anonimo, codigo, codigo_exclusao,
             usuario_id, autor_email, autor, conta_verificada, situacao)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, 0, 'Aberta')''',
            (oid, titulo, categoria, local, descricao, imagem, 1, codigo, codigo_exclusao)
        )
    db.commit()
    return jsonify({'id': oid, 'codigo': codigo, 'situacao': 'Aberta'})

@app.route('/api/ocorrencias/<oid>', methods=['GET'])
def api_obter_ocorrencia(oid):
    db = get_db()
    row = db.execute('SELECT * FROM ocorrencias WHERE id = ?', (oid,)).fetchone()
    if not row:
        return jsonify({'erro': 'não encontrado'}), 404
    oc = dict(row)
    oc['atualizacoes'] = [dict(r) for r in db.execute('SELECT * FROM atualizacoes WHERE ocorrencia_id = ? ORDER BY id', (oid,)).fetchall()]
    oc['comentarios'] = [dict(r) for r in db.execute('SELECT * FROM comentarios WHERE ocorrencia_id = ? ORDER BY id', (oid,)).fetchall()]
    return jsonify(oc)

@app.route('/api/ocorrencias/<oid>', methods=['PUT'])
def api_atualizar_ocorrencia(oid):
    db = get_db()
    oc = db.execute('SELECT * FROM ocorrencias WHERE id = ?', (oid,)).fetchone()
    if not oc:
        return jsonify({'erro': 'não encontrado'}), 404
    oc = dict(oc)
    data = request.get_json(force=True) or {}
    usuario = autenticar_por_token()
    codigo = (data.get('codigo') or '').strip().upper()

    pode_atualizar = False
    if usuario and (oc['usuario_id'] == usuario['id'] or oc['autor_email'] == usuario['email']):
        pode_atualizar = True
    elif oc['anonimo'] and codigo and codigo == oc['codigo_exclusao']:
        pode_atualizar = True

    if not pode_atualizar:
        return jsonify({'erro': 'não autorizado'}), 403

    campos = []
    valores = []
    if 'situacao' in data:
        campos.append('situacao = ?'); valores.append(data['situacao'])
    if campos:
        valores.append(oid)
        db.execute('UPDATE ocorrencias SET ' + ', '.join(campos) + ' WHERE id = ?', valores)

    texto = (data.get('texto') or '').strip()
    autor = (data.get('autor') or 'Morador(a)').strip()
    if texto:
        db.execute('INSERT INTO atualizacoes (ocorrencia_id, autor, texto, situacao, data) VALUES (?, ?, ?, ?, ?)',
                   (oid, autor, texto, data.get('situacao', oc['situacao']), datetime.now().strftime('%d/%m/%Y')))
    db.commit()
    return jsonify({'status': 'ok'})

@app.route('/api/ocorrencias/<oid>', methods=['DELETE'])
def api_deletar_ocorrencia(oid):
    db = get_db()
    oc = db.execute('SELECT * FROM ocorrencias WHERE id = ?', (oid,)).fetchone()
    if not oc:
        return jsonify({'erro': 'não encontrado'}), 404
    oc = dict(oc)
    data = request.get_json(force=True) or {}
    usuario = autenticar_por_token()
    codigo = (data.get('codigo') or '').strip().upper()

    pode = False
    if usuario and (oc['usuario_id'] == usuario['id'] or oc['autor_email'] == usuario['email']):
        pode = True
    elif oc['anonimo'] and codigo and codigo == oc['codigo_exclusao']:
        pode = True

    if not pode:
        return jsonify({'erro': 'não autorizado'}), 403

    db.execute('DELETE FROM comentarios WHERE ocorrencia_id = ?', (oid,))
    db.execute('DELETE FROM atualizacoes WHERE ocorrencia_id = ?', (oid,))
    db.execute('DELETE FROM ocorrencias WHERE id = ?', (oid,))
    db.commit()
    return jsonify({'status': 'ok'})

@app.route('/api/ocorrencias/<oid>/comentarios', methods=['POST'])
def api_adicionar_comentario(oid):
    db = get_db()
    oc = db.execute('SELECT id FROM ocorrencias WHERE id = ?', (oid,)).fetchone()
    if not oc:
        return jsonify({'erro': 'não encontrado'}), 404
    data = request.get_json(force=True) or {}
    autor = (data.get('autor') or 'Morador(a)').strip()
    texto = (data.get('texto') or '').strip()
    if not texto:
        return jsonify({'erro': 'texto obrigatório'}), 400
    db.execute('INSERT INTO comentarios (ocorrencia_id, autor, texto, data) VALUES (?, ?, ?, ?)',
               (oid, autor, texto, datetime.now().strftime('%d/%m/%Y')))
    db.commit()
    return jsonify({'status': 'ok'})

@app.route('/api/patrocinadores', methods=['GET'])
def api_patrocinadores():
    rows = get_db().execute('SELECT * FROM patrocinadores').fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/comercios', methods=['GET'])
def api_comercios():
    rows = get_db().execute('SELECT * FROM comercios').fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/eventos', methods=['GET'])
def api_eventos():
    rows = get_db().execute('SELECT * FROM eventos').fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/equipe', methods=['GET'])
def api_equipe():
    rows = get_db().execute('SELECT * FROM equipe').fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory(app.static_folder, path)

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)