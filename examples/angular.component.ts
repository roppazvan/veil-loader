// Angular 16+ standalone component.
import { Component, CUSTOM_ELEMENTS_SCHEMA, EventEmitter, Input, Output } from '@angular/core';
import 'veil-loader';

@Component({
  selector: 'app-generated-image',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <veil-loader [attr.phase]="src ? 'done' : 'loading'" (veil-revealed)="revealed.emit()">
      <img [attr.src]="src" [alt]="alt">
    </veil-loader>
  `,
})
export class GeneratedImageComponent {
  @Input() src: string | null = null;
  @Input() alt = '';
  @Output() revealed = new EventEmitter<void>();
}
