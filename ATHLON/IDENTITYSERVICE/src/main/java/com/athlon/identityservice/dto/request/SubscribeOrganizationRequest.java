package com.athlon.identityservice.dto.request;
import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public class SubscribeOrganizationRequest {

    @NotNull(message = "Organization UUID is required")
    private UUID organizationUuid;

    @NotNull(message = "Subscription Package UUID or plan code is required")
    private String packageUuid;

    private String paymentReference;

    private String billingCycle;

    public SubscribeOrganizationRequest() {
    }

    public UUID getOrganizationUuid() { return organizationUuid; }
    public void setOrganizationUuid(UUID organizationUuid) { this.organizationUuid = organizationUuid; }

    public String getPackageUuid() { return packageUuid; }
    public void setPackageUuid(String packageUuid) { this.packageUuid = packageUuid; }
    public void setPackageUuid(UUID packageUuid) { this.packageUuid = packageUuid != null ? packageUuid.toString() : null; }

    public String getPaymentReference() { return paymentReference; }
    public void setPaymentReference(String paymentReference) { this.paymentReference = paymentReference; }

    public String getBillingCycle() { return billingCycle; }
    public void setBillingCycle(String billingCycle) { this.billingCycle = billingCycle; }
}
