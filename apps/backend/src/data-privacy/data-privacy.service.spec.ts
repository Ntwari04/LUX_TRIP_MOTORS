import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataDeletionRequestStatus } from '@prisma/client';
import { DataPrivacyService } from './data-privacy.service';

describe('DataPrivacyService.requestDeletion', () => {
  let prisma: any;
  let service: DataPrivacyService;

  beforeEach(() => {
    prisma = {
      dataDeletionRequest: { findFirst: jest.fn(), create: jest.fn() },
    };
    service = new DataPrivacyService(prisma);
  });

  it('rejects a new request when one is already pending', async () => {
    prisma.dataDeletionRequest.findFirst.mockResolvedValue({ id: 'req-1', status: DataDeletionRequestStatus.PENDING });
    await expect(service.requestDeletion('customer-1')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.dataDeletionRequest.create).not.toHaveBeenCalled();
  });

  it('creates a request when none is pending', async () => {
    prisma.dataDeletionRequest.findFirst.mockResolvedValue(null);
    prisma.dataDeletionRequest.create.mockResolvedValue({ id: 'req-1' });

    await service.requestDeletion('customer-1');

    expect(prisma.dataDeletionRequest.create).toHaveBeenCalledWith({ data: { customerId: 'customer-1' } });
  });
});

describe('DataPrivacyService.resolve', () => {
  let prisma: any;
  let tx: any;
  let service: DataPrivacyService;

  beforeEach(() => {
    tx = {
      dataDeletionRequest: { update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'req-1', ...data })) },
      customer: { update: jest.fn() },
    };
    prisma = {
      dataDeletionRequest: { findUnique: jest.fn() },
      $transaction: jest.fn().mockImplementation((cb: any) => cb(tx)),
    };
    service = new DataPrivacyService(prisma);
  });

  it('rejects resolving an unknown request', async () => {
    prisma.dataDeletionRequest.findUnique.mockResolvedValue(null);
    await expect(service.resolve('req-1', 'admin-1', 'APPROVED')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects resolving a request that is already resolved', async () => {
    prisma.dataDeletionRequest.findUnique.mockResolvedValue({
      id: 'req-1',
      customerId: 'customer-1',
      status: DataDeletionRequestStatus.APPROVED,
    });
    await expect(service.resolve('req-1', 'admin-1', 'REJECTED')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('anonymizes the customer PII and sets isDeleted when approved', async () => {
    prisma.dataDeletionRequest.findUnique.mockResolvedValue({
      id: 'req-1',
      customerId: 'customer-1',
      status: DataDeletionRequestStatus.PENDING,
    });

    await service.resolve('req-1', 'admin-1', 'APPROVED', 'confirmed identity');

    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'customer-1' },
      data: expect.objectContaining({
        fullName: 'Deleted Customer',
        email: null,
        phone: 'deleted-customer-1',
        passwordHash: null,
        idDocumentUrl: null,
        isDeleted: true,
      }),
    });
    expect(tx.dataDeletionRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: expect.objectContaining({ status: 'APPROVED', resolvedByAdminId: 'admin-1', adminNote: 'confirmed identity' }),
    });
  });

  it('does not touch the customer row when rejected', async () => {
    prisma.dataDeletionRequest.findUnique.mockResolvedValue({
      id: 'req-1',
      customerId: 'customer-1',
      status: DataDeletionRequestStatus.PENDING,
    });

    await service.resolve('req-1', 'admin-1', 'REJECTED', 'insufficient proof of identity');

    expect(tx.customer.update).not.toHaveBeenCalled();
  });
});
