import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ChatService } from '../../services/chat.service';
import { ChatMessageDto } from '../../models/chat.model';

interface ChatMessage {
  role: 'ai' | 'user';
  text: string;
  time: string;
}

interface QuickAction {
  label: string;
  prompt: string;
  icon: string;
  color: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  role: 'ai',
  text: 'Bonjour, je suis votre assistant Product Owner IA. Je peux vous aider à générer un backlog, clarifier des besoins, préparer un sprint, analyser une réunion, ou répondre à vos questions sur l’historique du projet.',
  time: ''
};

@Component({
  selector: 'app-chat-ia',
  templateUrl: './chat-ia.component.html',
  styleUrl: './chat-ia.component.css',
  standalone: false,

})
export class ChatIAComponent implements OnInit {
  chatInput = '';
  isTyping = false;

  chatMessages: ChatMessage[] = [];

  private projectId = 0;
  private sessionId = 'default';

  quickActions: QuickAction[] = [
    {
      label: 'Générer un backlog',
      prompt: 'Génère un backlog agile à partir de la description de mon projet.',
      icon: 'fa-solid fa-list-check',
      color: '#a78bfa'
    },
    {
      label: 'Créer des user stories',
      prompt: 'Crée des user stories avec critères d’acceptation pour ce projet.',
      icon: 'fa-solid fa-clipboard-list',
      color: '#34d399'
    },
    {
      label: 'Définir la vision produit',
      prompt: 'Aide-moi à formaliser la vision produit, les objectifs et les personas.',
      icon: 'fa-solid fa-bullseye',
      color: '#60a5fa'
    },
    {
      label: 'Pourquoi ce choix ?',
      prompt: 'Explique-moi pourquoi certains choix ont été faits dans l’historique de ce projet.',
      icon: 'fa-solid fa-circle-question',
      color: '#fbbf24'
    },
    {
      label: 'Analyser une réunion',
      prompt: 'Résume les décisions et risques issus des réunions de ce projet.',
      icon: 'fa-solid fa-microphone-lines',
      color: '#22d3ee'
    }
  ];

  constructor(
    private chatService: ChatService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.projectId = this.resolveProjectId();
    this.loadHistory();
  }

  private resolveProjectId(): number {
    let currentRoute: ActivatedRoute | null = this.route;
    while (currentRoute) {
      const projectId = currentRoute.snapshot.paramMap.get('projectId');
      const id = currentRoute.snapshot.paramMap.get('id');
      if (projectId) return Number(projectId);
      if (id) return Number(id);
      currentRoute = currentRoute.parent;
    }
    return 0;
  }

  private loadHistory(): void {
    if (!this.projectId) {
      this.chatMessages = [{ ...WELCOME_MESSAGE, time: this.getCurrentTime() }];
      return;
    }

    this.chatService.getHistory(this.projectId, this.sessionId).subscribe({
      next: (conversation) => {
        const messages = (conversation.messages || [])
          .filter(m => m.role !== 'system')
          .map(m => this.toChatMessage(m));

        this.chatMessages = messages.length
          ? messages
          : [{ ...WELCOME_MESSAGE, time: this.getCurrentTime() }];

        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: () => {
        this.chatMessages = [{ ...WELCOME_MESSAGE, time: this.getCurrentTime() }];
      }
    });
  }

  private toChatMessage(m: ChatMessageDto): ChatMessage {
    return {
      role: m.role === 'assistant' ? 'ai' : 'user',
      text: m.content,
      time: m.created_at
        ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : this.getCurrentTime()
    };
  }

  sendChat(): void {
    const message = this.chatInput.trim();

    if (!message || this.isTyping) return;

    if (!this.projectId) {
      this.chatMessages.push({
        role: 'ai',
        text: 'Aucun projet sélectionné : impossible de consulter l’historique du projet.',
        time: this.getCurrentTime()
      });
      return;
    }

    this.chatMessages.push({
      role: 'user',
      text: message,
      time: this.getCurrentTime()
    });

    this.chatInput = '';
    this.isTyping = true;
    setTimeout(() => this.scrollToBottom(), 50);

    this.chatService.sendMessage(this.projectId, message, this.sessionId).subscribe({
      next: (res) => {
        this.chatMessages.push({
          role: 'ai',
          text: res.response,
          time: this.getCurrentTime()
        });
        this.isTyping = false;
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: () => {
        this.chatMessages.push({
          role: 'ai',
          text: 'Désolé, une erreur est survenue en contactant l’assistant IA. Réessayez.',
          time: this.getCurrentTime()
        });
        this.isTyping = false;
        setTimeout(() => this.scrollToBottom(), 50);
      }
    });
  }

  quickMsg(prompt: string): void {
    this.chatInput = prompt;
    this.sendChat();
  }

  clearChat(): void {
    this.sessionId = `session-${Date.now()}`;
    this.chatMessages = [
      {
        role: 'ai',
        text: 'Nouvelle conversation initialisée. Décrivez votre besoin produit ou choisissez une action rapide.',
        time: this.getCurrentTime()
      }
    ];

    this.chatInput = '';
    this.isTyping = false;
  }

  onChatKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendChat();
    }
  }

  private getCurrentTime(): string {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private scrollToBottom(): void {
    const chatBody = document.getElementById('chatBody');

    if (chatBody) {
      chatBody.scrollTop = chatBody.scrollHeight;
    }
  }
}
