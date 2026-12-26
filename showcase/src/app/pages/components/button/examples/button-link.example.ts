import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdButton, SdButtonItem } from '@sdcorejs/angular/components/button';

@Component({
  selector: 'app-button-link-example',
  standalone: true,
  imports: [SdButton, SdButtonItem],
  templateUrl: './button-link.example.html',
  styleUrl: './button-example.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonLinkExampleComponent {
  readonly locked = signal(false);
  readonly checking = signal(false);
  readonly message = signal('');
}
