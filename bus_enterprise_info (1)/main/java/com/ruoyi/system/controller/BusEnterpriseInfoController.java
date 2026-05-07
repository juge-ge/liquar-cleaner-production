package com.ruoyi.system.controller;

import java.util.List;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.common.annotation.Log;
import com.ruoyi.common.core.controller.BaseController;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.enums.BusinessType;
import com.ruoyi.system.domain.BusEnterpriseInfo;
import com.ruoyi.system.service.IBusEnterpriseInfoService;
import com.ruoyi.common.utils.poi.ExcelUtil;
import com.ruoyi.common.core.page.TableDataInfo;

/**
 * 企业信息Controller
 * 
 * @author ruoyi
 * @date 2026-05-07
 */
@RestController
@RequestMapping("/system/info")
public class BusEnterpriseInfoController extends BaseController
{
    @Autowired
    private IBusEnterpriseInfoService busEnterpriseInfoService;

    /**
     * 查询企业信息列表
     */
    @PreAuthorize("@ss.hasPermi('system:info:list')")
    @GetMapping("/list")
    public TableDataInfo list(BusEnterpriseInfo busEnterpriseInfo)
    {
        startPage();
        List<BusEnterpriseInfo> list = busEnterpriseInfoService.selectBusEnterpriseInfoList(busEnterpriseInfo);
        return getDataTable(list);
    }

    /**
     * 导出企业信息列表
     */
    @PreAuthorize("@ss.hasPermi('system:info:export')")
    @Log(title = "企业信息", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BusEnterpriseInfo busEnterpriseInfo)
    {
        List<BusEnterpriseInfo> list = busEnterpriseInfoService.selectBusEnterpriseInfoList(busEnterpriseInfo);
        ExcelUtil<BusEnterpriseInfo> util = new ExcelUtil<BusEnterpriseInfo>(BusEnterpriseInfo.class);
        util.exportExcel(response, list, "企业信息数据");
    }

    /**
     * 获取企业信息详细信息
     */
    @PreAuthorize("@ss.hasPermi('system:info:query')")
    @GetMapping(value = "/{enterpriseId}")
    public AjaxResult getInfo(@PathVariable("enterpriseId") Long enterpriseId)
    {
        return success(busEnterpriseInfoService.selectBusEnterpriseInfoByEnterpriseId(enterpriseId));
    }

    /**
     * 新增企业信息
     */
    @PreAuthorize("@ss.hasPermi('system:info:add')")
    @Log(title = "企业信息", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BusEnterpriseInfo busEnterpriseInfo)
    {
        return toAjax(busEnterpriseInfoService.insertBusEnterpriseInfo(busEnterpriseInfo));
    }

    /**
     * 修改企业信息
     */
    @PreAuthorize("@ss.hasPermi('system:info:edit')")
    @Log(title = "企业信息", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BusEnterpriseInfo busEnterpriseInfo)
    {
        return toAjax(busEnterpriseInfoService.updateBusEnterpriseInfo(busEnterpriseInfo));
    }

    /**
     * 删除企业信息
     */
    @PreAuthorize("@ss.hasPermi('system:info:remove')")
    @Log(title = "企业信息", businessType = BusinessType.DELETE)
	@DeleteMapping("/{enterpriseIds}")
    public AjaxResult remove(@PathVariable Long[] enterpriseIds)
    {
        return toAjax(busEnterpriseInfoService.deleteBusEnterpriseInfoByEnterpriseIds(enterpriseIds));
    }
}
