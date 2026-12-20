import { ChangeDetectionStrategy, Component } from "@angular/core";
import { QueryExampleComponent } from "./query-example/query-example.component";
import { MutationExampleComponent } from "./mutation-example/mutation-example.component";

@Component({
  selector: "app-root",
  imports: [QueryExampleComponent, MutationExampleComponent],
  template: `
    <div class="flex-row">
      <query-example></query-example>
      <mutation-example></mutation-example>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: block;
      padding: 2rem 3rem;
    }

    .flex-row {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      gap: 2rem;
    }
  `,
})
export class AppComponent {}
