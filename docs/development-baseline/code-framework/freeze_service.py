"""架构示例；Port/UoW由工程实施提供，非完整可运行服务。"""
async def freeze(command, context, ports, uow):
    # 主体、project和真实person_key由认证上下文解析，禁止信任请求体。
    context.require("plan.freeze")
    async with uow.transaction():
        receipt = await ports.idempotency.lock(command.key, command.digest, context)
        if receipt.completed:
            return receipt.response
        plan = await ports.plans.lock(command.plan_revision_id, context)
        plan.require_version(command.expected_version)
        await ports.policy.require_current(plan, context)
        await ports.qualifications.lock_and_check(plan.dependency_versions, context)
        plan.require_preflight_and_two_confirmations(command.config_hash)
        ir = ports.compiler.compile(plan.effective_config)
        plan.require_digest(ir.config_hash)
        manifest = await ports.plans.persist_manifest_and_units(ir, context)
        await ports.outbox.append("plan.frozen", manifest.event(), context)
        response = {"manifest_id": manifest.id, "config_hash": ir.config_hash}
        await ports.idempotency.complete(receipt, response)
        return response  # UoW先提交，再由HTTP发回；异常整体回滚。
