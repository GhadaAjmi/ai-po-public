import { TmplAstTextAttribute } from '@angular/compiler';
import { AfterViewInit, Component, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
   standalone: false
})

export class LandingComponent implements AfterViewInit {

  ngAfterViewInit(): void {
    this.initRevealObserver();
    this.initNavbar();
    this.initMobileMenu();
  }

  private initRevealObserver(): void {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll('.rv').forEach(el => observer.observe(el));
  }

  private initNavbar(): void {
    const nbar = document.getElementById('nbar');
    window.addEventListener('scroll', () => {
      if (nbar) {
        nbar.classList.toggle('scr', window.scrollY > 40);
      }
    });
  }

  private initMobileMenu(): void {
    const btn = document.getElementById('mbtog');
    const menu = document.getElementById('mbmenu');
    const barIcon = document.getElementById('barIcon');
    const xIcon = document.getElementById('xIcon');

    if (btn && menu) {
      btn.addEventListener('click', () => {
        const isOpen = menu.classList.toggle('open');
        if (barIcon) barIcon.style.display = isOpen ? 'none' : '';
        if (xIcon) xIcon.style.display = isOpen ? '' : 'none';
      });

      // Fermer le menu au clic sur un lien
      menu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          menu.classList.remove('open');
          if (barIcon) barIcon.style.display = '';
          if (xIcon) xIcon.style.display = 'none';
        });
      });
    }
  }
}