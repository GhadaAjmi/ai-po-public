import { Component, Input } from '@angular/core';
import Chart from 'chart.js/auto';

interface ChatMessage {
  role: 'ai' | 'user';
  text: string;
  time: string;
}

@Component({
  selector: 'app-authlayout',
  templateUrl: './authlayout.component.html',
  styleUrl: './authlayout.component.css',
     standalone: false

})


export class AuthlayoutComponent {


  @Input() isVisible = true;

  activeSection = 'overview';
  mobileMenuOpen = false;
  chatInput = '';
  isTyping = false;
  private charts: any[] = [];

  currentUser = {
    name: 'Utilisateur Démo',
    email: 'demo@exemple.com',
    role: 'Product Owner IA'
  };

  // ── Live feed ──────────────────────────────────────────
  liveItems = [
    { color: '#34d399', text: 'Agent Backlog — 12 US générées pour le projet stage', time: '3s' },
    { color: '#a78bfa', text: 'Agent Analyse — 3 acteurs identifiés', time: '22s' },
    { color: '#34d399', text: 'RAG ChromaDB — 47 chunks indexés', time: '1m' },
    { color: '#fbbf24', text: 'Whisper — Réunion sprint transcrite (47 min)', time: '4m' }
  ];

  // ── Agents ────────────────────────────────────────────
  agents = [
    {
      name: 'Agent Analyse des Besoins', sub: 'Requirement Analysis — LangGraph',
      icon: 'fa-solid fa-magnifying-glass', iconColor: '#34d399',
      iconBg: 'rgba(52,211,153,.12)', iconBorder: 'rgba(52,211,153,.2)',
      statusColor: '#34d399', statusClass: 'son', statusLabel: 'Actif',
      stats: [
        { val: '540', lbl: 'Besoins analysés', color: '' },
        { val: '98%', lbl: 'Précision', color: '#34d399' }
      ]
    },
    {
      name: 'Agent Product Owner', sub: 'Product Vision — Claude 3.5',
      icon: 'fa-solid fa-lightbulb', iconColor: '#a78bfa',
      iconBg: 'rgba(139,92,246,.12)', iconBorder: 'rgba(139,92,246,.2)',
      statusColor: '#8b5cf6', statusClass: 'sbz', statusLabel: 'Occupé',
      stats: [
        { val: '15', lbl: 'Epics créés', color: '' },
        { val: '42', lbl: 'Features générées', color: '#a78bfa' }
      ]
    },
    {
      name: 'Agent Backlog', sub: 'Agile Backlog — GPT-4o',
      icon: 'fa-solid fa-list-check', iconColor: '#60a5fa',
      iconBg: 'rgba(59,130,246,.12)', iconBorder: 'rgba(59,130,246,.2)',
      statusColor: '#34d399', statusClass: 'son', statusLabel: 'Actif',
      stats: [
        { val: '1 320', lbl: 'User Stories', color: '' },
        { val: '100%', lbl: 'MoSCoW', color: '#60a5fa' }
      ]
    },
    {
      name: 'Agent Mémoire', sub: 'RAG + ChromaDB',
      icon: 'fa-solid fa-brain', iconColor: '#fbbf24',
      iconBg: 'rgba(245,158,11,.1)', iconBorder: 'rgba(245,158,11,.2)',
      statusColor: '#f59e0b', statusClass: 'sid', statusLabel: 'Veille',
      stats: [
        { val: '234', lbl: 'Chunks indexés', color: '' },
        { val: '8', lbl: 'Documents RAG', color: '#fbbf24' }
      ]
    },
    {
      name: 'Agent Réunion', sub: 'Whisper AI — Transcription',
      icon: 'fa-solid fa-microphone', iconColor: '#f87171',
      iconBg: 'rgba(248,113,113,.1)', iconBorder: 'rgba(248,113,113,.2)',
      statusColor: '#34d399', statusClass: 'son', statusLabel: 'Actif',
      stats: [
        { val: '12', lbl: 'Réunions traitées', color: '' },
        { val: '87', lbl: 'Actions extraites', color: '#f87171' }
      ]
    },
    {
      name: 'Orchestrateur LangGraph', sub: 'Multi-Agents — Coordination',
      icon: 'fa-solid fa-diagram-project', iconColor: '#34d399',
      iconBg: 'rgba(52,211,153,.12)', iconBorder: 'rgba(52,211,153,.2)',
      statusColor: '#34d399', statusClass: 'son', statusLabel: 'Actif',
      stats: [
        { val: '6', lbl: 'Agents coordonnés', color: '' },
        { val: '100%', lbl: 'Disponibilité', color: '#34d399' }
      ]
    }
  ];

  // ── Chat ──────────────────────────────────────────────
  chatMessages: ChatMessage[] = [
    {
      role: 'ai',
      text: '👋 Bonjour ! Je suis votre assistant Product Owner IA. Décrivez votre projet et je génère automatiquement la vision produit, les personas, les epics et le backlog agile.',
      time: 'Assistant — À l\'instant'
    }
  ];

  quickActions = [
    { label: 'Générer le backlog', prompt: 'Génère le backlog complet pour une plateforme de gestion des stages', icon: 'fa-solid fa-list-check', color: 'var(--pur)' },
    { label: 'Analyser les besoins', prompt: 'Analyse les besoins fonctionnels d\'une application mobile de livraison', icon: 'fa-solid fa-magnifying-glass', color: '#34d399' },
    { label: 'Créer des User Stories', prompt: 'Crée des User Stories pour le module d\'authentification', icon: 'fa-solid fa-user-check', color: '#fbbf24' },
    { label: 'Vision produit', prompt: 'Génère la vision produit pour une marketplace B2B', icon: 'fa-solid fa-lightbulb', color: '#60a5fa' },
    { label: 'Rapport sprint', prompt: 'Génère un rapport de sprint avec les métriques clés', icon: 'fa-solid fa-file-lines', color: '#a78bfa' }
  ];

  // ── Analytics ──────────────────────────────────────────
  analyticsStats = [
    { val: '1 320', lbl: 'User Stories totales', delta: '↑ 24%', color: '#a78bfa', icon: 'fa-solid fa-list-check', iconColor: '#a78bfa', iconBg: 'rgba(139,92,246,.12)' },
    { val: '4.9 ★', lbl: 'Score qualité moy.', delta: '↑ 0.3', color: '#34d399', icon: 'fa-solid fa-star', iconColor: '#34d399', iconBg: 'rgba(52,211,153,.1)' },
    { val: '540', lbl: 'Besoins analysés', delta: '↑ 12%', color: '#60a5fa', icon: 'fa-solid fa-users', iconColor: '#60a5fa', iconBg: 'rgba(59,130,246,.1)' },
    { val: '87%', lbl: 'Taux de validation', delta: '↑ 5%', color: '#fbbf24', icon: 'fa-solid fa-percent', iconColor: '#fbbf24', iconBg: 'rgba(245,158,11,.1)' }
  ];

  agentPerfs = [
    { name: 'Agent Analyse', val: '98%', pct: '98%', color: '#34d399' },
    { name: 'Agent Backlog', val: '94%', pct: '94%', color: '#a78bfa' },
    { name: 'Agent Réunion', val: '89%', pct: '89%', color: '#60a5fa' },
    { name: 'Orchestrateur', val: '100%', pct: '100%', color: '#fbbf24' }
  ];

  // ── Backlog ────────────────────────────────────────────
  backlogItems = [
    { title: 'En tant qu\'étudiant, je veux postuler à un stage', actor: 'Acteur: Étudiant', epic: 'Gestion Stages', priority: 'Must Have', priorityClass: 'priority-must', points: '8', status: 'À faire', statusClass: 'sbz' },
    { title: 'En tant qu\'enseignant, je veux valider un rapport', actor: 'Acteur: Enseignant', epic: 'Suivi Académique', priority: 'Must Have', priorityClass: 'priority-must', points: '5', status: 'En cours', statusClass: 'son' },
    { title: 'En tant qu\'admin, je veux gérer les entreprises', actor: 'Acteur: Responsable', epic: 'Administration', priority: 'Should Have', priorityClass: 'priority-should', points: '13', status: 'À faire', statusClass: 'sbz' },
    { title: 'En tant qu\'étudiant, je veux consulter mes évaluations', actor: 'Acteur: Étudiant', epic: 'Évaluations', priority: 'Could Have', priorityClass: 'priority-could', points: '3', status: 'Fait', statusClass: 'son' },
    { title: 'En tant qu\'entreprise, je veux publier une offre', actor: 'Acteur: Entreprise', epic: 'Gestion Stages', priority: 'Must Have', priorityClass: 'priority-must', points: '8', status: 'À faire', statusClass: 'sbz' }
  ];

  // ── Mémoire RAG ────────────────────────────────────────
  memoryItems = [
    { title: 'Cahier des charges', sub: 'PDF — 42 pages', icon: 'fa-solid fa-file-pdf', iconColor: '#f87171', iconBg: 'rgba(248,113,113,.1)', status: 'Indexé', statusClass: 'son', desc: '234 chunks vectorisés dans ChromaDB. Dernière mise à jour il y a 2h.' },
    { title: 'Réunions précédentes', sub: '12 transcriptions Whisper', icon: 'fa-solid fa-microphone', iconColor: '#60a5fa', iconBg: 'rgba(59,130,246,.12)', status: 'Indexé', statusClass: 'son', desc: '87 décisions et actions extraites et stockées en mémoire persistante.' },
    { title: 'Standards Agile', sub: 'Base de connaissances', icon: 'fa-solid fa-book', iconColor: '#a78bfa', iconBg: 'rgba(139,92,246,.12)', status: 'Sync', statusClass: 'sbz', desc: 'Scrum, SAFe, MoSCoW — 156 pages de référentiel Agile indexées.' }
  ];

  // ── Réunions ──────────────────────────────────────────
  meetingItems = [
    { title: 'Sprint Planning — S1', date: '20 juin 2026', duration: '1h 12min', actions: '8', status: 'Transcrit', statusClass: 'son' },
    { title: 'Réunion des besoins — V2', date: '18 juin 2026', duration: '47min', actions: '5', status: 'Transcrit', statusClass: 'son' },
    { title: 'Review sprint 3', date: '15 juin 2026', duration: '38min', actions: '3', status: 'Archivé', statusClass: 'sid' },
    { title: 'Kick-off projet stage', date: '1 juin 2026', duration: '1h 34min', actions: '12', status: 'Archivé', statusClass: 'sid' }
  ];

  // ── Préférences ────────────────────────────────────────
  preferences = [
    { label: 'Mode sombre', desc: 'Basculer le thème de l\'interface', enabled: true },
    { label: 'Notifications email', desc: 'Résumé quotidien des performances', enabled: true },
    { label: 'Auto-escalade IA', desc: 'Escalader si confiance < 70%', enabled: true },
    { label: 'Analytiques d\'usage', desc: 'Partager les données anonymes', enabled: false },
    { label: 'Mémorisation RAG auto', desc: 'Indexer automatiquement les nouveaux docs', enabled: true }
  ];

  // ── Lifecycle ──────────────────────────────────────────
  ngOnInit(): void {}

  ngAfterViewInit(): void {
    setTimeout(() => this.initCharts(), 300);
  }

  ngOnDestroy(): void {
    this.charts.forEach(c => c?.destroy());
  }

  // ── Navigation ────────────────────────────────────────
  onSectionChange(section: string): void {
    this.activeSection = section;
    if (this.mobileMenuOpen) this.closeMobileMenu();
    if (section === 'analytics') {
      setTimeout(() => this.initAnalyticsChart(), 100);
    }
    if (section === 'overview') {
      setTimeout(() => this.initOverviewChart(), 100);
    }
  }

  onLogout(): void {
    // Émettre logout vers le parent
  }

  onThemeToggle(): void {
    document.body.classList.toggle('lm');
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    const sidebar = document.getElementById('dbSidebar');
    sidebar?.classList.toggle('mob-open', this.mobileMenuOpen);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
    document.getElementById('dbSidebar')?.classList.remove('mob-open');
  }

  // ── Chat ──────────────────────────────────────────────
  onChatKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendChat();
    }
  }

  sendChat(): void {
    const text = this.chatInput.trim();
    if (!text || this.isTyping) return;

    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    this.chatMessages.push({ role: 'user', text, time: `Vous — ${now}` });
    this.chatInput = '';
    this.isTyping = true;
    this.scrollChat();

    setTimeout(() => {
      this.isTyping = false;
      this.chatMessages.push({
        role: 'ai',
        text: this.generateAIResponse(text),
        time: `Assistant — ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
      });
      this.scrollChat();
    }, 1800);
  }

  quickMsg(prompt: string): void {
    this.chatInput = prompt;
    this.sendChat();
  }

  clearChat(): void {
    this.chatMessages = [{
      role: 'ai',
      text: '👋 Nouvelle conversation démarrée. Comment puis-je vous aider ?',
      time: 'Assistant — À l\'instant'
    }];
  }

  private generateAIResponse(input: string): string {
    const lower = input.toLowerCase();
    if (lower.includes('backlog') || lower.includes('user stor')) {
      return '✅ Backlog généré ! 12 User Stories créées, 4 Features identifiées, 2 Epics définis. Priorisation MoSCoW appliquée : 5 Must Have, 4 Should Have, 3 Could Have.';
    }
    if (lower.includes('analys') || lower.includes('besoin')) {
      return '🔍 Analyse terminée. Acteurs détectés : Étudiant, Enseignant, Responsable. 8 contraintes fonctionnelles, 3 contraintes non-fonctionnelles identifiées.';
    }
    if (lower.includes('vision') || lower.includes('produit')) {
      return '💡 Vision produit générée : "Plateforme intelligente permettant aux étudiants de gérer leur parcours de stage de bout en bout, avec accompagnement IA personnalisé."';
    }
    if (lower.includes('réunion') || lower.includes('transcript')) {
      return '🎙️ Whisper activé. Prêt à transcrire votre réunion. Uploadez le fichier audio ou démarrez l\'enregistrement.';
    }
    return `🤖 J'ai bien reçu votre demande. Les agents IA analysent : "${input}". Résultat disponible dans quelques instants.`;
  }

  private scrollChat(): void {
    setTimeout(() => {
      const body = document.getElementById('chatBody');
      if (body) body.scrollTop = body.scrollHeight;
    }, 50);
  }

  // ── Charts ────────────────────────────────────────────
  private initCharts(): void {
    this.initOverviewChart();
  }

  private initOverviewChart(): void {
    const el = document.getElementById('ovChart') as HTMLCanvasElement;
    if (!el || !(window as any).Chart) return;
    const existing = Chart.getChart(el);
    if (existing) existing.destroy();

    const labels = Array.from({ length: 30 }, (_, i) => `J-${29 - i}`);
    const data = Array.from({ length: 30 }, () => Math.floor(20 + Math.random() * 80));

    const chart = new Chart(el, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139,92,246,.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: '#8b5cf6'
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { display: false },
          y: { display: false }
        }
      }
    });
    this.charts.push(chart);
  }

  private initAnalyticsChart(): void {
    const el = document.getElementById('anChart') as HTMLCanvasElement;
    if (!el || !(window as any).Chart) return;
    const existing = Chart.getChart(el);
    if (existing) existing.destroy();

    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const chart = new Chart(el, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [{
          label: 'User Stories',
          data: [45, 78, 92, 110, 134, 160, 145, 178, 200, 220, 245, 280],
          backgroundColor: 'rgba(139,92,246,.5)',
          borderColor: '#8b5cf6',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6b6b8a', font: { size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { color: '#6b6b8a', font: { size: 11 } } }
        }
      }
    });
    this.charts.push(chart);
  }
}