/**
 * Todo o texto do site fica aqui. Editar este arquivo muda o site inteiro.
 */

export type Fato = { rotulo: string; valor: string }

export const SOBRE: { titulo: string; paragrafos: string[]; fatos: Fato[] } = {
  titulo: 'Aprendo construindo. E publico antes de estar pronto.',
  paragrafos: [
    'Tenho 16 anos e moro em Presidente Getúlio, no Alto Vale do Itajaí (SC). Estudo no IFC de Ibirama, no 2º ano do ensino médio integrado ao Técnico em Informática, e desde 2025 sou bolsista de iniciação científica no projeto LexiCube.',
    'Construo o produto inteiro: interface, API, banco de dados e deploy. Prefiro entregar algo pequeno funcionando e no ar do que um plano grande na gaveta. É assim que mantenho hoje um marketplace local, um agente de vendas no WhatsApp e um pipeline de análise de notícias com LLMs.',
    'Se aparece um problema, eu resolvo com código. Depois eu melhoro.',
  ],
  fatos: [
    { rotulo: 'Base', valor: 'Presidente Getúlio, SC' },
    { rotulo: 'Formação', valor: 'IFC Ibirama · Técnico em Informática' },
    { rotulo: 'Bolsa', valor: 'PVI2822-2025 · LexiCube' },
    { rotulo: 'Stack', valor: 'TypeScript, React, Node.js, Python, MySQL' },
    { rotulo: 'Foco', valor: 'Produto web, IA aplicada e dados' },
  ],
}

/** Como eu trabalho: os quatro passos, do jeito que eu faço de verdade. */
export type Passo = { numero: string; titulo: string; texto: string }

export const PROCESSO: Passo[] = [
  {
    numero: '1',
    titulo: 'Entender',
    texto:
      'Antes de escrever, procuro o problema de verdade: quem usa, quando usa e onde dói. Se eu não consigo explicar em uma frase, ainda não entendi.',
  },
  {
    numero: '2',
    titulo: 'Construir pequeno',
    texto:
      'A menor versão que funciona de ponta a ponta: tela, API, banco e deploy. Sem maquete que não clica e sem dado falso para enfeitar.',
  },
  {
    numero: '3',
    titulo: 'Publicar',
    texto:
      'Coloco no ar e vejo gente usando. Feedback de quem usa vale mais que qualquer plano guardado na gaveta.',
  },
  {
    numero: '4',
    titulo: 'Melhorar',
    texto:
      'Meço, corto o que ninguém usa e ajusto o que trava. Repito até o produto virar rotina na vida de alguém.',
  },
]

/** Serviços: três frentes de trabalho, cada uma com prova real no ar. */
export type Servico = {
  numero: string
  nome: string
  paraQuem: string
  entregas: string[]
  prova: string
  provaLink?: string
  cta: string
}

export const TITULO_SERVICOS =
  'Três frentes de trabalho, cada uma com prova real no ar: marketplace local, agente de vendas no WhatsApp e sistema com login e banco.'

export const SERVICOS: Servico[] = [
  {
    numero: '01',
    nome: 'Site ou landing page',
    paraQuem:
      'Para negócio local que precisa sair do cartão, aparecer no Google e virar contato de cliente.',
    entregas: [
      'Página rápida, responsiva e com cara profissional',
      'Texto e estrutura que transformam visita em cliente',
      'Deploy incluído, com o site no ar e link para compartilhar',
    ],
    prova:
      'Prova real: o site da Le Blanc Odontologia, em Ibirama, feito com as fotos da própria clínica e no ar.',
    provaLink: '/leblanc/',
    cta: 'Olá, Vinícius! Quero um orçamento para um site ou landing page.',
  },
  {
    numero: '02',
    nome: 'Automação e IA no WhatsApp',
    paraQuem:
      'Para quem atende e vende pelo WhatsApp e perde tempo repetindo resposta e esquecendo follow-up.',
    entregas: [
      'Atendimento automático que responde na hora, de dia e de noite',
      'Respostas com IA sobre produtos, preço e prazo',
      'Avisos e acompanhamento de venda sem esforço manual',
    ],
    prova:
      'Prova real: Odorizzi AI, agente de vendas no WhatsApp que atende e vende sozinho.',
    cta: 'Olá, Vinícius! Quero um orçamento para automação e IA no WhatsApp.',
  },
  {
    numero: '03',
    nome: 'Sistema web sob medida',
    paraQuem:
      'Para quem precisa de painel, login e dados organizados, sem viver refém de planilha.',
    entregas: [
      'Painel para gerenciar o negócio de qualquer lugar',
      'Login seguro com níveis de acesso por usuário',
      'Banco de dados com backup e sem perder informação',
    ],
    prova:
      'Prova real: LexiCube, sistema com painel, login e banco, e Enemzeiro, plataforma com login social.',
    cta: 'Olá, Vinícius! Quero um orçamento para um sistema web sob medida.',
  },
]

/** Timeline: do mais recente para o mais antigo. */
export type Etapa = { ano: string; titulo: string; texto: string; agora?: boolean }

export const TRAJETORIA: Etapa[] = [
  {
    ano: '2026',
    titulo: 'MICTI 2026, Categoria 2',
    texto:
      'LexiCube selecionado para a mostra do IFC em Fraiburgo, de 24 a 26 de novembro. Levo o pipeline inteiro funcionando: coleta, extração de entidades, classificação e resumo.',
    agora: true,
  },
  {
    ano: '2026',
    titulo: 'Produtos próprios no ar',
    texto:
      'O site da Le Blanc, o Odorizzi AI e este portfólio saem do rascunho: marca, interface, backend e deploy feitos por mim, do começo ao fim.',
  },
  {
    ano: '2025',
    titulo: 'Bolsa de iniciação científica (PVI2822-2025)',
    texto:
      'Aprovação no Edital ENPEX 15/2025 com o projeto LexiCube: análise de notícias com LLMs e OLAP. Primeiro contato sério com pipeline de dados, NER e modelo de linguagem rodando em produção.',
  },
  {
    ano: '2025',
    titulo: 'IFC Ibirama: Técnico em Informática',
    texto:
      'Ingresso no ensino médio integrado ao curso técnico. A base que sustenta o resto: lógica, estrutura de dados, banco de dados e desenvolvimento de sistemas.',
  },
]

export type Status = 'no-ar' | 'dev' | 'pausa'

export type Projeto = {
  numero: string
  nome: string
  papel: string
  resumo: string
  stack: string[]
  status: Status
  statusTexto: string
  link?: string
  imagem?: string
  poster?: boolean
  novo?: boolean
}

export const TITULO_PROJETOS = 'Cinco coisas que construí e estão no mundo.'

export const PROJETOS: Projeto[] = [
  {
    numero: '01',
    nome: 'Le Blanc Odontologia',
    papel: 'Site para clínica · Ibirama, SC',
    resumo:
      'Página de clínica odontológica feita com as fotos do próprio consultório. Sou o autor: interface, conteúdo, fotos tratadas e o site no ar num endereço próprio, servindo de demonstração para a clínica.',
    stack: ['HTML', 'CSS', 'JavaScript', 'Vercel'],
    status: 'no-ar',
    statusTexto: 'Demonstração no ar',
    link: '/leblanc/',
    imagem: '/projetos/le-blanc.jpg',
  },
  {
    numero: '02',
    nome: 'Cidade 3D',
    papel: 'Mundo navegável · Three.js',
    resumo:
      'Um mundo que roda 24 horas: ruas com semáforo de verdade, carros que param no vermelho e viram na esquina, pedestres na faixa e o dia inteiro passando em ciclo real. Roda 100% no navegador, sem servidor.',
    stack: ['Three.js', 'WebGL', 'GLTF', 'Animação procedural'],
    status: 'no-ar',
    statusTexto: 'No ar',
    link: '/cidade',
    imagem: '/projetos/cidade-3d.jpg',
    novo: true,
  },
  {
    numero: '03',
    nome: 'Morph Auto',
    papel: 'Edição de imagem com IA',
    resumo:
      'Transforma foto de carro tirada na rua em foto de anúncio, com fundo e iluminação de estúdio. Editor com IA, extensão de Chrome e pipeline de tratamento de imagem.',
    stack: ['React', 'Chrome Extension', 'IA de imagem'],
    status: 'no-ar',
    statusTexto: 'No ar',
    link: '/morph',
    imagem: '/projetos/morph.jpg',
  },
  {
    numero: '04',
    nome: 'Achadinhos Shopee',
    papel: 'Curadoria de ofertas · automação',
    resumo:
      'Página com as ofertas do dia escolhidas a dedo, preço conferido e botão que leva direto para a Shopee. Por trás, um robô coleta, filtra e publica sozinho todos os dias.',
    stack: ['Node.js', 'Automação', 'Meta Ads'],
    status: 'no-ar',
    statusTexto: 'No ar',
    link: '/achadinho',
    imagem: '/projetos/achadinhos.jpg',
  },
  {
    numero: '05',
    nome: 'LexiCube',
    papel: 'Pesquisa · bolsa PVI2822-2025',
    resumo:
      'Análise de notícias com LLMs e OLAP: coleta por RSS, extração de entidades, classificação e resumo, tudo consolidado em um data warehouse. É o projeto da minha bolsa de iniciação científica no IFC.',
    stack: ['Python', 'LLM', 'NER', 'SQL', 'Flask'],
    status: 'dev',
    statusTexto: 'Em desenvolvimento',
    poster: true,
  },
  {
    numero: '06',
    nome: 'Enemzeiro',
    papel: 'Plataforma de estudos',
    resumo:
      'Plataforma de estudos para o ENEM com trilhas, simulados e correção. Login social, painel de desempenho e conteúdo que o aluno acompanha dia a dia.',
    stack: ['React', 'Node.js', 'Neon', 'Auth'],
    status: 'no-ar',
    statusTexto: 'No ar',
    link: '/enemzeiro',
    imagem: '/projetos/enemzeiro.jpg',
  },
]

/** O que não entrou em card, mas está no ar. */
export const OUTROS: { nome: string; papel: string; link?: string }[] = [
  { nome: 'Caderneta', papel: 'Fiado digital com PIX', link: '/caderneta' },
  { nome: 'Odorizzi AI', papel: 'Agente de vendas no WhatsApp' },
  { nome: 'Este portfólio', papel: 'React + Vite, sem framework de animação', link: 'https://www.viniciusodorizzi.com' },
]

/** Formulário de contato: textos e opções. Nada é salvo no site. */
export const FORMULARIO = {
  titulo: 'Conte sua ideia por aqui',
  sub: 'Preencha e sua mensagem chega pronta no meu WhatsApp.',
  nome: {
    rotulo: 'Seu nome',
    placeholder: 'Como posso te chamar?',
    erro: 'Escreva seu nome para eu saber com quem estou falando.',
  },
  tipo: {
    rotulo: 'Tipo de projeto',
    placeholder: 'Escolha o tipo de projeto',
    erro: 'Escolha o tipo de projeto para eu preparar o orçamento.',
    opcoes: ['Site ou landing page', 'Automação e IA no WhatsApp', 'Sistema web sob medida'],
  },
  mensagem: {
    rotulo: 'Mensagem',
    placeholder: 'Conte o que você precisa, em poucas linhas.',
    erro: 'Escreva o que você precisa para eu responder com algo útil.',
  },
  botao: 'Abrir no WhatsApp',
  ajuda: 'Nada é salvo neste site: o botão só abre o WhatsApp com a mensagem pronta.',
  sucesso: 'WhatsApp aberto em outra aba. Se não abriu, use os links abaixo.',
}

export const CONTATO = {
  github: 'https://github.com/ViniciusOdorizziHoppe',
  linkedin: 'https://www.linkedin.com/in/vinicius-odorizzi-5aa319353',
  instagram: 'https://www.instagram.com/vinicius.odorizzi',
  email: 'viniciushoppe@outlook.com',
  whatsapp: 'https://wa.me/5547996815316',
  whatsappTexto: '(47) 99681-5316',
  cidade: 'Presidente Getúlio, SC',
}

export const REDES: { nome: string; href: string }[] = [
  { nome: 'LinkedIn', href: CONTATO.linkedin },
  { nome: 'GitHub', href: CONTATO.github },
  { nome: 'Instagram', href: CONTATO.instagram },
  { nome: 'WhatsApp', href: CONTATO.whatsapp },
]
