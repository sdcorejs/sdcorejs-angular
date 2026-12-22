import { ActivatedRoute, ActivatedRouteSnapshot, Data, ParamMap, Params, UrlSegment, convertToParamMap } from '@angular/router';
import { BehaviorSubject, Observable, isObservable, of } from 'rxjs';
import { distinctUntilChanged, map, switchMap } from 'rxjs/operators';

export const shallowEqual = (a: Record<string, unknown> | null | undefined, b: Record<string, unknown> | null | undefined): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(key => {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    const left = a[key];
    const right = b[key];
    return (
      left === right ||
      (Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((v, i) => v === right[i]))
    );
  });
};

const sameSegments = (a: UrlSegment[], b: UrlSegment[]): boolean =>
  a === b ||
  (a.length === b.length &&
    a.every((segment, index) => segment.path === b[index].path && shallowEqual(segment.parameters, b[index].parameters)));

/**
 * `ActivatedRoute` "sống" của một tab: proxy (vẫn `instanceof ActivatedRoute`) luôn trỏ route mới nhất của path tab đó.
 *
 * why: tab-router giữ component sống khi người dùng sang tab khác. Quay lại tab, Angular tạo `ActivatedRoute` MỚI cho
 * path đó; subscription mà component đã đăng ký trên route cũ không bao giờ phát nữa, nên component không biết query
 * đã đổi. Proxy chuyển nguồn sang route mới (`setTarget`) và không phát lại giá trị trùng.
 */
export class SdTabActivatedRouteRef {
  #target: ActivatedRoute;
  readonly #source: BehaviorSubject<ActivatedRoute | ActivatedRouteSnapshot>;
  readonly route: ActivatedRoute;

  constructor(initial: ActivatedRoute, snapshot?: ActivatedRouteSnapshot) {
    this.#target = initial;
    // why: Angular có thể tái sử dụng một ActivatedRoute cho nhiều ID. Outlet chốt snapshot
    // tại NavigationEnd để tab nền không nhận dữ liệu hoặc ghi query của bản ghi đang mở.
    this.#source = new BehaviorSubject<ActivatedRoute | ActivatedRouteSnapshot>(snapshot ?? initial);
    const follow = <T>(pick: (route: ActivatedRoute | ActivatedRouteSnapshot) => Observable<T> | T, equal: (a: T, b: T) => boolean) =>
      this.#source.pipe(
        switchMap(source => {
          const value = pick(source);
          return isObservable(value) ? value : of(value);
        }),
        distinctUntilChanged(equal)
      );

    const params = follow<Params>(route => route.params, shallowEqual);
    const queryParams = follow<Params>(route => route.queryParams, shallowEqual);
    const overrides: Record<PropertyKey, unknown> = {
      params,
      queryParams,
      fragment: follow<string | null>(
        route => route.fragment,
        (a, b) => a === b
      ),
      data: follow<Data>(route => route.data, shallowEqual),
      url: follow<UrlSegment[]>(route => route.url, sameSegments),
      title: follow<string | undefined>(
        route => route.title,
        (a, b) => a === b
      ),
      paramMap: params.pipe(map((value): ParamMap => convertToParamMap(value))),
      queryParamMap: queryParams.pipe(map((value): ParamMap => convertToParamMap(value))),
    };

    this.route = new Proxy(Object.create(ActivatedRoute.prototype) as ActivatedRoute, {
      get: (_, property) => {
        if (property === 'snapshot') return this.#source.value === this.#target ? this.#target.snapshot : this.#source.value;
        if (Object.prototype.hasOwnProperty.call(overrides, property)) return overrides[property];
        const target = this.#target;
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set: (_, property, value) => Reflect.set(this.#target, property, value),
      has: (_, property) => Object.prototype.hasOwnProperty.call(overrides, property) || property in this.#target,
      getPrototypeOf: () => ActivatedRoute.prototype,
    });
  }

  /** Route Angular mà proxy đang theo. */
  get target(): ActivatedRoute {
    return this.#target;
  }

  /** Chuyển proxy sang route mới của cùng path (tab được mở lại / điều hướng tới). */
  setTarget(route: ActivatedRoute, snapshot?: ActivatedRouteSnapshot): void {
    this.#target = route;
    const source = snapshot ?? route;
    if (source !== this.#source.value) this.#source.next(source);
  }
}
