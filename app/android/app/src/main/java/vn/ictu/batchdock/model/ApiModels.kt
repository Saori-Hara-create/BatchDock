package vn.ictu.batchdock.model

import com.google.gson.annotations.SerializedName

data class ApiResponse<T>(
    val success: Boolean,
    val message: String? = null,
    val data: T? = null,
    @SerializedName("error_code") val errorCode: String? = null,
)

data class HealthData(
    val timestamp: String,
)

data class LoginRequest(
    val username: String,
    val password: String,
)

data class UserProfile(
    val id: Int,
    val username: String,
    val email: String? = null,
    val role: String,
    @SerializedName("full_name") val fullName: String,
)

data class LoginData(
    val token: String,
    val user: UserProfile,
)
