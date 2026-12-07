import type { SdMapPanelItem, SdMapPanelLayer } from '@sdcorejs/angular/components/map-panel';

// Fictional sample data for the sd-map-panel page: a delivery fleet, its drop-off points and depots.

export interface DemoStop {
  readonly kind: 'vehicle' | 'drop' | 'depot';
  readonly code: string;
  readonly team?: string;
  readonly status: string;
  /** "3/5" drops done, vehicles only. */
  readonly progress?: string;
}

export const DEMO_LAYERS: readonly SdMapPanelLayer[] = [
  { id: 'vehicle', label: 'Phương tiện', color: 'primary' },
  { id: 'drop', label: 'Điểm giao', color: 'success' },
  { id: 'depot', label: 'Kho', color: 'warning' },
];

/** 10 minutes: an older position is marked "Vị trí cũ". */
export const DEMO_STALE_AFTER = 10 * 60_000;

const minutesAgo = (now: number, minutes: number): Date => new Date(now - minutes * 60_000);

/** Ten vehicles, five drop-off points and two depots around a fictional city centre (one vehicle without a position). */
export function demoFleet(now = Date.now()): SdMapPanelItem<DemoStop>[] {
  const vehicle = (
    number: number,
    team: string,
    status: string,
    progress: string,
    position: { lat: number; lng: number } | null,
    minutes: number
  ): SdMapPanelItem<DemoStop> => {
    const label = String(number).padStart(2, '0');
    return {
      id: `xe-${label}`,
      title: `Xe ${label}`,
      subtitle: `${team} · ${progress} điểm`,
      label,
      color: 'primary',
      layer: 'vehicle',
      position,
      updatedAt: minutesAgo(now, minutes),
      data: { kind: 'vehicle', code: `XE-${label}`, team, status, progress },
    };
  };
  const drop = (number: number, title: string, position: { lat: number; lng: number }): SdMapPanelItem<DemoStop> => ({
    id: `diem-${number}`,
    title,
    subtitle: 'Chờ giao',
    label: `G${number}`,
    color: 'success',
    layer: 'drop',
    position,
    data: { kind: 'drop', code: `DG-${number}`, status: 'Chờ giao' },
  });
  const depot = (number: number, title: string, position: { lat: number; lng: number }): SdMapPanelItem<DemoStop> => ({
    id: `kho-${number}`,
    title,
    subtitle: 'Mở 6:00 – 22:00',
    label: `K${number}`,
    color: 'warning',
    layer: 'depot',
    position,
    data: { kind: 'depot', code: `KHO-${number}`, status: 'Đang mở' },
  });
  return [
    vehicle(1, 'Tổ giao A', 'Đang chạy', '3/5', { lat: 10.779, lng: 106.699 }, 1),
    vehicle(2, 'Tổ giao A', 'Đang chạy', '1/4', { lat: 10.792, lng: 106.676 }, 2),
    vehicle(3, 'Tổ giao B', 'Dừng', '2/6', { lat: 10.758, lng: 106.662 }, 18),
    vehicle(4, 'Tổ giao B', 'Chưa xuất phát', '0/5', null, 40),
    vehicle(5, 'Tổ giao C', 'Đang chạy', '4/4', { lat: 10.812, lng: 106.714 }, 3),
    vehicle(6, 'Tổ giao C', 'Đang chạy', '2/3', { lat: 10.769, lng: 106.731 }, 5),
    vehicle(7, 'Tổ giao D', 'Dừng', '5/7', { lat: 10.826, lng: 106.682 }, 25),
    vehicle(8, 'Tổ giao D', 'Đang chạy', '1/2', { lat: 10.744, lng: 106.703 }, 1),
    drop(1, 'Điểm giao Hoa Sen', { lat: 10.786, lng: 106.689 }),
    drop(2, 'Điểm giao Bến Cảng', { lat: 10.751, lng: 106.718 }),
    drop(3, 'Điểm giao Chợ Mới', { lat: 10.802, lng: 106.659 }),
    drop(4, 'Điểm giao Công Viên', { lat: 10.818, lng: 106.731 }),
    drop(5, 'Điểm giao Ga Tây', { lat: 10.765, lng: 106.645 }),
    depot(1, 'Kho Trung Tâm', { lat: 10.772, lng: 106.684 }),
    depot(2, 'Kho Phía Bắc', { lat: 10.838, lng: 106.705 }),
  ];
}

/** `count` vehicles spread over a grid, for the 500-item example. */
export function demoLargeFleet(count: number, now = Date.now()): SdMapPanelItem<DemoStop>[] {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(3, '0');
    const row = Math.floor(index / 25);
    const column = index % 25;
    return {
      id: `xe-${number}`,
      title: `Xe ${number}`,
      subtitle: `Tổ giao ${String.fromCharCode(65 + (index % 6))}`,
      label: number,
      color: 'primary',
      layer: 'vehicle',
      position: index % 50 === 49 ? null : { lat: 10.72 + row * 0.006, lng: 106.62 + column * 0.006 },
      updatedAt: minutesAgo(now, index % 30),
      data: { kind: 'vehicle', code: `XE-${number}`, status: 'Đang chạy' },
    };
  });
}
