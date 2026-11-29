import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LangLinkPipe } from '../../pipes/lang-link.pipe';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [MatIconModule, RouterLink, TranslatePipe, LangLinkPipe],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {}
