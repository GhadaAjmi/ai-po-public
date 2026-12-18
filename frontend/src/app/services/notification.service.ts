import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  duration: number;
}

const DEFAULT_TITLES: Record<NotificationType, string> = {
  success: 'Succès',
  error: 'Erreur',
  warning: 'Attention',
  info: 'Information'
};

const DEFAULT_DURATIONS: Record<NotificationType, number> = {
  success: 4000,
  error: 7000,
  warning: 6000,
  info: 5000
};

/**
 * Service de notifications global — remplace window.alert() par des toasts
 * cohérents avec le thème de l'application (voir NotificationsComponent).
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  private readonly notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  readonly notifications$ = this.notificationsSubject.asObservable();

  private nextId = 1;

  success(message: string, title?: string, duration?: number): void {
    this.push('success', message, title, duration);
  }

  error(message: string, title?: string, duration?: number): void {
    this.push('error', message, title, duration);
  }

  warning(message: string, title?: string, duration?: number): void {
    this.push('warning', message, title, duration);
  }

  info(message: string, title?: string, duration?: number): void {
    this.push('info', message, title, duration);
  }

  dismiss(id: number): void {
    this.notificationsSubject.next(this.notificationsSubject.value.filter(n => n.id !== id));
  }

  clear(): void {
    this.notificationsSubject.next([]);
  }

  private push(type: NotificationType, message: string, title?: string, duration?: number): void {
    const notification: AppNotification = {
      id: this.nextId++,
      type,
      title: title || DEFAULT_TITLES[type],
      message,
      duration: duration ?? DEFAULT_DURATIONS[type]
    };

    this.notificationsSubject.next([...this.notificationsSubject.value, notification]);

    if (notification.duration > 0) {
      setTimeout(() => this.dismiss(notification.id), notification.duration);
    }
  }
}
