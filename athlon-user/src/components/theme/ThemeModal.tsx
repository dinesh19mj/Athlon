'use client';

import React from 'react';
import { Modal } from 'antd';
import { ThemeSelector } from './ThemeSelector';
import { Palette, X } from 'lucide-react';

interface ThemeModalProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeModal({ open, onClose }: ThemeModalProps) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={420}
      centered
      className="athlon-theme-modal"
      styles={{
        body: {
          backgroundColor: 'transparent',
          padding: 0,
        },
        header: {
          backgroundColor: 'transparent',
          marginBottom: 12,
        },
      }}
      title={
        <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-foreground">
          <Palette className="w-4 h-4 text-primary" />
          <span>Appearance</span>
        </div>
      }
    >
      <div className="pt-0.5">
        <ThemeSelector />
      </div>
    </Modal>
  );
}
