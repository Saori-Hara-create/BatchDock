package vn.ictu.batchdock

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import vn.ictu.batchdock.data.api.ApiClient
import vn.ictu.batchdock.model.LoginRequest
import vn.ictu.batchdock.model.UserProfile
import vn.ictu.batchdock.ui.theme.BatchDockTheme
import vn.ictu.batchdock.ui.theme.MintAccent
import vn.ictu.batchdock.ui.theme.MintForest
import vn.ictu.batchdock.ui.theme.MintSoft
import vn.ictu.batchdock.ui.theme.MintTextSecondary

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            BatchDockTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background,
                ) {
                    BatchDockAndroidRoot()
                }
            }
        }
    }
}

@Composable
private fun BatchDockAndroidRoot() {
    var baseUrl by remember { mutableStateOf(BuildConfig.API_BASE_URL) }
    var username by remember { mutableStateOf("staff1") }
    var password by remember { mutableStateOf("staff123") }
    var healthStatus by remember { mutableStateOf("Đang kiểm tra /api/health...") }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }
    var loggedInUser by remember { mutableStateOf<UserProfile?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(baseUrl) {
        try {
            val res = ApiClient.create(baseUrl).health()
            healthStatus = if (res.isSuccessful && res.body()?.success == true) {
                "GET /api/health: OK"
            } else {
                "API phản hồi HTTP ${res.code()}"
            }
        } catch (e: Exception) {
            healthStatus = "Chưa kết nối được backend (${e.localizedMessage ?: "lỗi mạng"})"
        }
    }

    if (loggedInUser != null) {
        val user = loggedInUser!!
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                text = "BatchDock Kho — ${user.fullName}",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = "Vai trò: ${user.role} · Thin-client REST API (NFR-07)",
                color = MintTextSecondary,
            )
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MintSoft),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Khung Android Tuần 7 đã xác thực JWT thành công.",
                        fontWeight = FontWeight.SemiBold,
                        color = MintForest,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Các màn hình thao tác kho SCR-AND-02..05 (đơn hàng, tồn kho/nhập kho, phiếu nhặt & tiến độ đợt xuất, tra cứu SKU) sẽ được nối ở Tuần 8 theo đúng ranh giới G4.",
                        fontSize = 13.sp,
                        color = MintForest,
                    )
                }
            }
            OutlinedButton(
                onClick = {
                    ApiClient.bearerToken = null
                    loggedInUser = null
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Đăng xuất")
            }
        }
        return
    }

    // SCR-AND-01: Login & Backend Health (touch targets >= 48dp per Material 3 & pro-rules.md)
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = Modifier
                .size(58.dp)
                .background(MintAccent, RoundedCornerShape(16.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text("BD", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = MintForest)
        }
        Spacer(Modifier.height(10.dp))
        Text("BatchDock Kho", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
        Text("Ứng dụng thao tác kho Android Kotlin (SCR-AND-01)", fontSize = 13.sp, color = MintTextSecondary)

        Spacer(Modifier.height(18.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Color.White),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                OutlinedTextField(
                    value = baseUrl,
                    onValueChange = { baseUrl = it },
                    label = { Text("Địa chỉ Backend (BASE_URL)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("Tên đăng nhập") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("Mật khẩu") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    modifier = Modifier.fillMaxWidth(),
                )

                errorMsg?.let { msg ->
                    Text(text = msg, color = Color(0xFF991B1B), fontSize = 13.sp)
                }

                Button(
                    onClick = {
                        errorMsg = null
                        loading = true
                        scope.launch {
                            try {
                                val api = ApiClient.create(baseUrl)
                                val res = api.login(LoginRequest(username.trim(), password))
                                val body = res.body()
                                if (res.isSuccessful && body?.success == true && body.data != null) {
                                    ApiClient.bearerToken = body.data.token
                                    loggedInUser = body.data.user
                                } else {
                                    errorMsg = "Đăng nhập thất bại (HTTP ${res.code()}). Kiểm tra tài khoản hoặc mật khẩu."
                                }
                            } catch (e: Exception) {
                                errorMsg = "Không kết nối được backend: ${e.localizedMessage ?: "Lỗi mạng"}"
                            } finally {
                                loading = false
                            }
                        }
                    },
                    enabled = !loading && username.isNotBlank() && password.isNotBlank(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                ) {
                    Text(if (loading) "Đang xác thực..." else "Đăng nhập", fontWeight = FontWeight.Bold)
                }
            }
        }

        Spacer(Modifier.height(12.dp))
        Text(text = healthStatus, fontSize = 12.sp, color = MintTextSecondary)
    }
}
