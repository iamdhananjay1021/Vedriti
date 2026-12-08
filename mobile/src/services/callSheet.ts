let listener: (() => void) | null = null;

export const onCallSheet = (next: () => void) => {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
};

export const showCallSheet = () => {
  if (!listener) return false;
  listener();
  return true;
};
