import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { LinkService, Link } from './link.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule, DatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  private linkService = inject(LinkService);

  url = '';
  readonly links = signal<Link[]>([]);
  readonly newLink = signal<Link | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);

  ngOnInit(): void {
    this.loadLinks();
  }

  private loadLinks(): void {
    this.linkService.getLinks().subscribe({
      next: (data) => this.links.set(data),
    });
  }

  submit(): void {
    if (!/^https?:\/\/.+/i.test(this.url)) {
      this.error.set('Please enter a valid http or https URL.');
      return;
    }
    this.error.set(null);
    this.newLink.set(null);
    this.loading.set(true);

    this.linkService.createLink(this.url).subscribe({
      next: (link) => {
        this.newLink.set(link);
        this.url = '';
        this.loading.set(false);
        this.loadLinks();
      },
      error: (err) => {
        const msg = err?.error?.error ?? 'Network error — please try again.';
        this.error.set(msg);
        this.loading.set(false);
      },
    });
  }
}
