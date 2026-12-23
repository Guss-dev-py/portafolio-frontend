import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useReorderDrag } from '../useReorderDrag';

function List({ onCommit }: { onCommit: (from: number, to: number) => void }) {
  const drag = useReorderDrag({ count: 3, enabled: true, onCommit });
  return [0, 1, 2].map(i => (
    <div key={i} ref={el => { drag.registerRow(i, el); }}>
      <button type="button" onPointerDown={drag.onPointerDown(i)}>fila {i}</button>
    </div>
  ));
}

function dragFirstRowDown() {
  const handle = screen.getByRole('button', { name: 'fila 0' });
  vi.spyOn(handle.parentElement!, 'getBoundingClientRect').mockReturnValue({ height: 40 } as DOMRect);
  fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientY: 0 });
  fireEvent.pointerMove(handle, { pointerId: 1, clientY: 80 });
  return handle;
}

describe('useReorderDrag', () => {
  it('soltar la fila en otro lugar confirma el cambio', () => {
    const onCommit = vi.fn();
    render(<List onCommit={onCommit} />);
    fireEvent.pointerUp(dragFirstRowDown(), { pointerId: 1 });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith(0, 2);
  });

  it('si la lista desaparece a mitad del arrastre, no confirma nada', () => {
    const onCommit = vi.fn();
    const { unmount } = render(<List onCommit={onCommit} />);
    const handle = dragFirstRowDown();
    unmount();
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(onCommit).not.toHaveBeenCalled();
  });
});
