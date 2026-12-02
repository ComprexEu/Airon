import { confirm, connectFeedback, toast } from '../feedback';

describe('toast', () => {
  it('should reach the host when a host is connected', () => {
    // given
    const onToast = jest.fn();
    const disconnect = connectFeedback({ onToast, onConfirm: jest.fn() });

    // when
    toast('success', 'Saved', 'All good');

    // then
    expect(onToast).toHaveBeenCalledWith(expect.objectContaining({ type: 'success', title: 'Saved', message: 'All good' }));
    disconnect();
  });
});

describe('confirm', () => {
  it('should resolve to the answer from the dialog when a host is connected', async () => {
    // given
    const disconnect = connectFeedback({ onToast: jest.fn(), onConfirm: (request) => request.resolve(true) });

    // when
    const isConfirmed = await confirm({ title: 'Delete?' });

    // then
    expect(isConfirmed).toBe(true);
    disconnect();
  });

  it('should resolve to false when no host is connected', async () => {
    // given no connected host

    // when
    const isConfirmed = await confirm({ title: 'Delete?' });

    // then
    expect(isConfirmed).toBe(false);
  });
});
