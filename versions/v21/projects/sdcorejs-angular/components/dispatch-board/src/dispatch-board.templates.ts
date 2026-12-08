import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { SdSchedulerEventTemplateContext, SdSchedulerResourceTemplateContext } from '@sdcorejs/angular/components/scheduler';
import type { SdDispatchJob, SdDispatchOption } from './dispatch-board.model';

/** Context of `sdDispatchJobTemplate`. */
export interface SdDispatchJobTemplateContext<J = unknown> {
  $implicit: SdDispatchJob<J>;
  job: SdDispatchJob<J>;
  /** This job is being placed. */
  placing: boolean;
  /** The board is narrower than 900px (44px cards). */
  compact: boolean;
}

/** Context of `sdDispatchEventTemplate`: the context of `sdSchedulerEventTemplate`. */
export type SdDispatchEventTemplateContext<E = unknown, R = unknown> = SdSchedulerEventTemplateContext<E, R>;

/** Context of `sdDispatchResourceTemplate`: the context of `sdSchedulerResourceTemplate`. */
export type SdDispatchResourceTemplateContext<R = unknown> = SdSchedulerResourceTemplateContext<R>;

/**
 * Replaces the body of a job card (title, meta, badges). The card frame, the name button, "Locked" and the
 * "Assign to…" button stay; put no interactive element inside. `let-job`.
 */
@Directive({ selector: 'ng-template[sdDispatchJobTemplate]', standalone: true })
export class SdDispatchJobTemplateDirective<J = unknown, E = unknown, R = unknown> {
  /** Bind the option for strict generic template inference, or use the bare attribute. */
  readonly option = input<SdDispatchOption<J, E, R> | ''>('', { alias: 'sdDispatchJobTemplate' });
  readonly template = inject<TemplateRef<SdDispatchJobTemplateContext<J>>>(TemplateRef);
  static ngTemplateContextGuard<J, E, R>(
    _directive: SdDispatchJobTemplateDirective<J, E, R>,
    _context: unknown
  ): _context is SdDispatchJobTemplateContext<J> {
    return true;
  }
}

/** Replaces the content of an assigned block; passed to `sdSchedulerEventTemplate`. `let-event`. */
@Directive({ selector: 'ng-template[sdDispatchEventTemplate]', standalone: true })
export class SdDispatchEventTemplateDirective<J = unknown, E = unknown, R = unknown> {
  /** Bind the option for strict generic template inference, or use the bare attribute. */
  readonly option = input<SdDispatchOption<J, E, R> | ''>('', { alias: 'sdDispatchEventTemplate' });
  readonly template = inject<TemplateRef<SdDispatchEventTemplateContext<E, R>>>(TemplateRef);
  static ngTemplateContextGuard<J, E, R>(
    _directive: SdDispatchEventTemplateDirective<J, E, R>,
    _context: unknown
  ): _context is SdDispatchEventTemplateContext<E, R> {
    return true;
  }
}

/**
 * Replaces the name part of a resource cell; passed to `sdSchedulerResourceTemplate`. The refusal reason and the
 * capacity bar are still added after it. `let-resource`.
 */
@Directive({ selector: 'ng-template[sdDispatchResourceTemplate]', standalone: true })
export class SdDispatchResourceTemplateDirective<J = unknown, E = unknown, R = unknown> {
  /** Bind the option for strict generic template inference, or use the bare attribute. */
  readonly option = input<SdDispatchOption<J, E, R> | ''>('', { alias: 'sdDispatchResourceTemplate' });
  readonly template = inject<TemplateRef<SdDispatchResourceTemplateContext<R>>>(TemplateRef);
  static ngTemplateContextGuard<J, E, R>(
    _directive: SdDispatchResourceTemplateDirective<J, E, R>,
    _context: unknown
  ): _context is SdDispatchResourceTemplateContext<R> {
    return true;
  }
}
